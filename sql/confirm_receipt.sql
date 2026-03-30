-- ============================================================
-- 🔐 CONFIRM RECEIPT: ระบบยืนยันรับสินค้าและโอนเงินจาก Escrow
-- ============================================================
-- เมื่อผู้ชนะประมูลกด "Confirm Receipt":
--   1. เช็คว่า listing นี้ status = 'sold' และ payment_status = 'escrow'
--   2. เช็คว่าคนกดเป็นผู้ชนะจริง (current_bidder_id)
--   3. หักค่าธรรมเนียม 10% จากราคาชนะ
--   4. โอนเงิน 90% เข้า wallet ของเจ้าของสินค้า (owner)
--   5. ลด held_balance (escrow) ของ owner ลง
--   6. อัปเดต payment_status เป็น 'completed'
--   7. บันทึก transaction สำหรับ owner
-- ============================================================

CREATE OR REPLACE FUNCTION confirm_receipt(p_listing_id INT, p_user_id INT)
RETURNS VOID AS $$
DECLARE
    v_listing RECORD;
    v_fee NUMERIC;
    v_payout NUMERIC;
BEGIN
    -- 1. ดึงข้อมูล listing
    SELECT * INTO v_listing
    FROM waste_listings
    WHERE id = p_listing_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'ไม่พบรายการนี้ในระบบ';
    END IF;

    -- 2. เช็คว่าสถานะถูกต้อง
    IF v_listing.status != 'sold' THEN
        RAISE EXCEPTION 'รายการนี้ยังไม่ได้ปิดการขาย';
    END IF;

    IF v_listing.payment_status != 'escrow' THEN
        RAISE EXCEPTION 'รายการนี้ไม่ได้อยู่ในสถานะ Escrow';
    END IF;

    -- 3. เช็คว่าคนกดเป็นผู้ชนะจริง
    IF v_listing.current_bidder_id != p_user_id THEN
        RAISE EXCEPTION 'คุณไม่ใช่ผู้ชนะการประมูลนี้';
    END IF;

    -- 4. คำนวณค่าธรรมเนียม 10% และเงินที่จะได้
    v_fee := v_listing.current_price * 0.10;
    v_payout := v_listing.current_price - v_fee;

    -- 5. โอนเงินเข้า wallet ของเจ้าของ (balance + payout, held_balance - current_price)
    UPDATE wallets
    SET balance = balance + v_payout,
        held_balance = GREATEST(held_balance - v_listing.current_price, 0)
    WHERE user_id = v_listing.owner_id;

    -- 6. อัปเดต payment_status เป็น completed
    UPDATE waste_listings
    SET payment_status = 'completed'
    WHERE id = p_listing_id;

    -- 7. บันทึก transaction สำหรับ owner (ได้รับเงิน)
    INSERT INTO transactions (user_id, type, amount, description)
    VALUES (
        v_listing.owner_id,
        'deposit',
        v_payout,
        'รับเงินจากการขาย: ' || v_listing.title || ' (หักค่าธรรมเนียม 10%)'
    );

    -- 8. บันทึก transaction สำหรับค่าธรรมเนียมแพลตฟอร์ม (optional logging)
    INSERT INTO transactions (user_id, type, amount, description)
    VALUES (
        v_listing.owner_id,
        'fee',
        -v_fee,
        'ค่าธรรมเนียมแพลตฟอร์ม 10%: ' || v_listing.title
    );

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
