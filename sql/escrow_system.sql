-- ============================================================
-- 🔄 UPDATE buy_now: เพิ่มระบบ Escrow เข้าไป
-- ============================================================
-- เมื่อผู้ซื้อกด Buy It Now:
--   1. หักเงินจาก bidder wallet
--   2. ย้ายเงินเข้า held_balance (escrow) ของ owner
--   3. อัปเดต listing เป็น status='sold', payment_status='escrow'
-- ============================================================

CREATE OR REPLACE FUNCTION buy_now(p_listing_id INT, p_user_id INT)
RETURNS VOID AS $$
DECLARE
    v_listing RECORD;
    v_bidder_balance NUMERIC;
BEGIN
    -- ดึงข้อมูล listing
    SELECT * INTO v_listing
    FROM waste_listings
    WHERE id = p_listing_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'ไม่พบรายการนี้';
    END IF;

    IF v_listing.status != 'open' THEN
        RAISE EXCEPTION 'รายการนี้ปิดไปแล้ว';
    END IF;

    IF v_listing.buy_it_now_price IS NULL OR v_listing.buy_it_now_price <= 0 THEN
        RAISE EXCEPTION 'รายการนี้ไม่มีราคาซื้อทันที';
    END IF;

    -- เช็คเงินคงเหลือ
    SELECT balance INTO v_bidder_balance
    FROM wallets WHERE user_id = p_user_id;

    IF v_bidder_balance IS NULL OR v_bidder_balance < v_listing.buy_it_now_price THEN
        RAISE EXCEPTION 'ยอดเงินไม่เพียงพอ กรุณาเติมเงินก่อนดำเนินการ';
    END IF;

    -- หักเงิน bidder
    UPDATE wallets
    SET balance = balance - v_listing.buy_it_now_price
    WHERE user_id = p_user_id;

    -- เพิ่มเข้า held_balance (escrow) ของ owner
    UPDATE wallets
    SET held_balance = COALESCE(held_balance, 0) + v_listing.buy_it_now_price
    WHERE user_id = v_listing.owner_id;

    -- อัปเดต listing
    UPDATE waste_listings
    SET status = 'sold',
        current_price = v_listing.buy_it_now_price,
        current_bidder_id = p_user_id,
        payment_status = 'escrow'
    WHERE id = p_listing_id;

    -- บันทึก transaction สำหรับ bidder
    INSERT INTO transactions (user_id, type, amount, description)
    VALUES (
        p_user_id,
        'purchase',
        -v_listing.buy_it_now_price,
        'ซื้อทันที (Buy It Now): ' || v_listing.title
    );

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ============================================================
-- 🔄 UPDATE place_bid: เพิ่มระบบ Escrow (ล็อกเงิน)
-- ============================================================
-- เมื่อวางประมูล:
--   1. หักเงินจาก bidder wallet เข้า held
--   2. คืนเงิน held ให้คนเก่า (ถ้ามี)
--   3. อัปเดต listing
-- ============================================================

CREATE OR REPLACE FUNCTION place_bid(
    p_listing_id INT,
    p_user_id INT,
    p_bid_amount NUMERIC,
    p_current_version INT
)
RETURNS VOID AS $$
DECLARE
    v_listing RECORD;
    v_bidder_balance NUMERIC;
    v_previous_bidder INT;
    v_previous_price NUMERIC;
BEGIN
    -- ดึง listing
    SELECT * INTO v_listing
    FROM waste_listings WHERE id = p_listing_id;

    IF NOT FOUND THEN RAISE EXCEPTION 'ไม่พบรายการ'; END IF;
    IF v_listing.status != 'open' THEN RAISE EXCEPTION 'รายการปิดแล้ว'; END IF;
    IF v_listing.version != p_current_version THEN RAISE EXCEPTION 'ข้อมูลไม่ตรงกัน กรุณารีเฟรช'; END IF;
    IF p_bid_amount <= v_listing.current_price THEN RAISE EXCEPTION 'ราคาต้องสูงกว่าราคาปัจจุบัน'; END IF;
    IF p_bid_amount < v_listing.current_price + v_listing.min_increment THEN RAISE EXCEPTION 'ราคาต้องเพิ่มขั้นต่ำ'; END IF;

    -- เช็คเงิน bidder
    SELECT balance INTO v_bidder_balance
    FROM wallets WHERE user_id = p_user_id;

    IF v_bidder_balance IS NULL OR v_bidder_balance < p_bid_amount THEN
        RAISE EXCEPTION 'ยอดเงินไม่เพียงพอสำหรับการประมูล';
    END IF;

    -- จำคนเก่า
    v_previous_bidder := v_listing.current_bidder_id;
    v_previous_price := v_listing.current_price;

    -- คืนเงินคนเก่า (ถ้ามี และไม่ใช่ราคาตั้งต้น)
    IF v_previous_bidder IS NOT NULL AND v_previous_bidder != p_user_id THEN
        UPDATE wallets SET balance = balance + v_previous_price WHERE user_id = v_previous_bidder;
    END IF;

    -- หักเงิน bidder ใหม่
    UPDATE wallets SET balance = balance - p_bid_amount WHERE user_id = p_user_id;

    -- อัปเดต listing
    UPDATE waste_listings
    SET current_price = p_bid_amount,
        current_bidder_id = p_user_id,
        version = version + 1
    WHERE id = p_listing_id;

    -- บันทึก bid log
    INSERT INTO bid_logs (listing_id, user_id, amount)
    VALUES (p_listing_id, p_user_id, p_bid_amount);

    -- บันทึก bids table
    INSERT INTO bids (listing_id, user_id, bid_amount)
    VALUES (p_listing_id, p_user_id, p_bid_amount);

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- ============================================================
-- ⏰ end_auction: เมื่อประมูลหมดเวลา
-- ============================================================
-- ให้รันเป็น Cron job หรือ Edge Function:
-- เช็คทุก listing ที่ end_time < now() AND status = 'open'
--   → ถ้ามีคนประมูล: status='sold', payment_status='escrow', 
--     ย้ายเงินเข้า held_balance ของ owner
--   → ถ้าไม่มีคนประมูล: status='expired'
-- ============================================================

CREATE OR REPLACE FUNCTION end_expired_auctions()
RETURNS VOID AS $$
DECLARE
    v_listing RECORD;
BEGIN
    FOR v_listing IN
        SELECT * FROM waste_listings
        WHERE status = 'open' AND end_time < NOW()
    LOOP
        IF v_listing.current_bidder_id IS NOT NULL THEN
            -- มีผู้ชนะ → ย้ายเข้า escrow
            UPDATE waste_listings
            SET status = 'sold', payment_status = 'escrow'
            WHERE id = v_listing.id;

            -- เพิ่ม held_balance ให้ owner
            UPDATE wallets
            SET held_balance = COALESCE(held_balance, 0) + v_listing.current_price
            WHERE user_id = v_listing.owner_id;
        ELSE
            -- ไม่มีคนประมูล → หมดอายุ
            UPDATE waste_listings
            SET status = 'expired'
            WHERE id = v_listing.id;
        END IF;
    END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
