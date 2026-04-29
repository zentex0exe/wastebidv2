-- ============================================================
-- 🔄 SECURE AUCTION SYSTEM (RE-IMPLEMENTED)
-- ============================================================

-- Drop old insecure functions
DROP FUNCTION IF EXISTS buy_now(INT, INT);
DROP FUNCTION IF EXISTS place_bid(INT, INT, NUMERIC, INT);

-- 1. PLACE BID: Secure version
-- Automatically gets User ID from auth.jwt()
CREATE OR REPLACE FUNCTION place_bid(
    arg_listing_id INT,
    arg_bid_amount NUMERIC,
    arg_current_version INT
)
RETURNS VOID AS $$
DECLARE
    v_user_id INT;
    v_user_email TEXT;
    v_listing RECORD;
    v_bidder_balance NUMERIC;
    v_previous_bidder INT;
    v_previous_price NUMERIC;
BEGIN
    -- Get Current User from JWT
    v_user_email := LOWER(auth.jwt() ->> 'email');
    SELECT id INTO v_user_id FROM users WHERE LOWER(email) = v_user_email;
    
    IF v_user_id IS NULL THEN 
        RAISE EXCEPTION 'Authentication required'; 
    END IF;

    -- Lock listing for update to prevent race conditions
    SELECT * INTO v_listing
    FROM waste_listings 
    WHERE id = arg_listing_id 
    FOR UPDATE;

    IF NOT FOUND THEN RAISE EXCEPTION 'Listing not found'; END IF;
    IF v_listing.status != 'open' THEN RAISE EXCEPTION 'Auction is no longer open'; END IF;
    IF v_listing.end_time < NOW() THEN RAISE EXCEPTION 'Auction has expired'; END IF;
    IF v_listing.version != arg_current_version THEN RAISE EXCEPTION 'Listing was updated by another user. Please refresh.'; END IF;
    IF v_listing.owner_id = v_user_id THEN RAISE EXCEPTION 'You cannot bid on your own listing'; END IF;
    
    IF arg_bid_amount < v_listing.current_price + v_listing.min_increment THEN 
        RAISE EXCEPTION 'Bid amount must be at least current price + minimum increment'; 
    END IF;

    -- 1. Check Balance
    SELECT balance INTO v_bidder_balance
    FROM wallets WHERE user_id = v_user_id FOR UPDATE;

    IF v_bidder_balance IS NULL OR v_bidder_balance < arg_bid_amount THEN
        RAISE EXCEPTION 'Insufficient balance in wallet';
    END IF;

    -- 2. Refund previous bidder
    v_previous_bidder := v_listing.current_bidder_id;
    v_previous_price := v_listing.current_price;
    
    IF v_previous_bidder IS NOT NULL THEN
        UPDATE wallets 
        SET held_balance = GREATEST(held_balance - v_previous_price, 0),
            balance = balance + v_previous_price
        WHERE user_id = v_previous_bidder;
        
        -- Notify previous bidder they were outbid
        INSERT INTO notifications (user_id, title, message, type)
        VALUES (v_previous_bidder, 'มีผู้ให้ราคาสูงกว่า!', 'คุณถูกเสนอราคาที่สูงกว่าไปแล้ว : ' || v_listing.title, 'outbid');
    END IF;

    -- 3. Lock new bidder's funds
    UPDATE wallets 
    SET balance = balance - arg_bid_amount,
        held_balance = COALESCE(held_balance, 0) + arg_bid_amount
    WHERE user_id = v_user_id;

    -- 4. Update Listing
    UPDATE waste_listings
    SET current_price = arg_bid_amount,
        current_bidder_id = v_user_id,
        version = version + 1
    WHERE id = arg_listing_id;

    -- 5. Logs & Notifications
    INSERT INTO bid_logs (listing_id, user_id, amount, action)
    VALUES (arg_listing_id, v_user_id, arg_bid_amount, 'bid');

    -- Notify Owner
    INSERT INTO notifications (user_id, title, message, type)
    VALUES (v_listing.owner_id, 'มีผู้เสนอราคาใหม่', 'มีการเสนอราคาใหม่ ฿' || arg_bid_amount || ' ในสินค้าของคุณ: ' || v_listing.title, 'system');

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 2. BUY NOW: Secure version
CREATE OR REPLACE FUNCTION buy_now(arg_listing_id INT)
RETURNS VOID AS $$
DECLARE
    v_user_id INT;
    v_user_email TEXT;
    v_listing RECORD;
    v_bidder_balance NUMERIC;
BEGIN
    -- Get Current User
    v_user_email := LOWER(auth.jwt() ->> 'email');
    SELECT id INTO v_user_id FROM users WHERE LOWER(email) = v_user_email;
    
    IF v_user_id IS NULL THEN 
        RAISE EXCEPTION 'Authentication required'; 
    END IF;

    -- Lock listing
    SELECT * INTO v_listing
    FROM waste_listings
    WHERE id = arg_listing_id
    FOR UPDATE;

    IF NOT FOUND THEN RAISE EXCEPTION 'Listing not found'; END IF;
    IF v_listing.status != 'open' THEN RAISE EXCEPTION 'Item is no longer available'; END IF;
    IF v_listing.buy_it_now_price IS NULL OR v_listing.buy_it_now_price <= 0 THEN
        RAISE EXCEPTION 'This listing does not support Buy It Now';
    END IF;
    IF v_listing.owner_id = v_user_id THEN RAISE EXCEPTION 'You cannot buy your own item'; END IF;

    -- Check Balance
    SELECT balance INTO v_bidder_balance
    FROM wallets WHERE user_id = v_user_id FOR UPDATE;

    IF v_bidder_balance IS NULL OR v_bidder_balance < v_listing.buy_it_now_price THEN
        RAISE EXCEPTION 'Insufficient balance';
    END IF;

    -- Refund existing bidder if any
    IF v_listing.current_bidder_id IS NOT NULL THEN
        UPDATE wallets 
        SET held_balance = GREATEST(held_balance - v_listing.current_price, 0),
            balance = balance + v_listing.current_price
        WHERE user_id = v_listing.current_bidder_id;
        
        INSERT INTO notifications (user_id, title, message, type)
        VALUES (v_listing.current_bidder_id, 'การประมูลสิ้นสุด', 'มีผู้ซื้อสินค้า: ' || v_listing.title || ' ในราคาซื้อทันทีไปแล้ว', 'outbid');
    END IF;

    -- Transfer funds: Bidder Balance -> Owner Held
    UPDATE wallets
    SET balance = balance - v_listing.buy_it_now_price
    WHERE user_id = v_user_id;

    INSERT INTO wallets (user_id, balance, held_balance)
    VALUES (v_listing.owner_id, 0, v_listing.buy_it_now_price)
    ON CONFLICT (user_id)
    DO UPDATE SET held_balance = COALESCE(wallets.held_balance, 0) + v_listing.buy_it_now_price;

    -- Update Listing status
    UPDATE waste_listings
    SET status = 'sold',
        current_price = v_listing.buy_it_now_price,
        current_bidder_id = v_user_id,
        payment_status = 'escrow',
        end_time = NOW()
    WHERE id = arg_listing_id;

    -- Transactions & Notifications
    INSERT INTO transactions (user_id, type, amount, description)
    VALUES (v_user_id, 'purchase', -v_listing.buy_it_now_price, 'Buy It Now: ' || v_listing.title);

    INSERT INTO transactions (user_id, type, amount, description)
    VALUES (v_listing.owner_id, 'escrow_hold', v_listing.buy_it_now_price, 'Escrow Hold: ' || v_listing.title);

    INSERT INTO notifications (user_id, title, message, type)
    VALUES (v_listing.owner_id, 'สินค้าถูกขายแล้ว!', 'สินค้าของคุณ ' || v_listing.title || ' ถูกซื้อโดย ' || v_user_email, 'won');

END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 3. CONFIRM RECEIPT: Move funds from Held to Balance
CREATE OR REPLACE FUNCTION confirm_receipt(arg_listing_id INT)
RETURNS VOID AS $$
DECLARE
    v_user_id INT;
    v_user_email TEXT;
    v_listing RECORD;
    v_payout NUMERIC;
BEGIN
    -- Get Current User
    v_user_email := LOWER(auth.jwt() ->> 'email');
    SELECT id INTO v_user_id FROM users WHERE LOWER(email) = v_user_email;

    SELECT * INTO v_listing FROM waste_listings WHERE id = arg_listing_id;
    IF NOT FOUND THEN RAISE EXCEPTION 'Listing not found'; END IF;
    IF v_listing.current_bidder_id != v_user_id THEN RAISE EXCEPTION 'Only the winner can confirm receipt'; END IF;
    IF v_listing.payment_status != 'escrow' THEN RAISE EXCEPTION 'Invalid payment status'; END IF;

    -- 95% Payout to owner, 5% fee
    v_payout := v_listing.current_price * 0.95;

    INSERT INTO wallets (user_id, balance, held_balance)
    VALUES (v_listing.owner_id, v_payout, 0)
    ON CONFLICT (user_id)
    DO UPDATE SET 
        balance = COALESCE(wallets.balance, 0) + v_payout,
        held_balance = GREATEST(COALESCE(wallets.held_balance, 0) - v_listing.current_price, 0);

    UPDATE waste_listings 
    SET payment_status = 'completed' 
    WHERE id = arg_listing_id;

    INSERT INTO transactions (user_id, type, amount, description) 
    VALUES (v_listing.owner_id, 'payout', v_payout, 'Payout for: ' || v_listing.title || ' (5% fee applied)');

    INSERT INTO notifications (user_id, title, message, type)
    VALUES (v_listing.owner_id, 'ได้รับเงินแล้ว', 'เงินค่าสินค้า ' || v_listing.title || ' ถูกเพิ่มเข้ากระเป๋าของคุณแล้ว', 'system');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 4. DEPOSIT: Securely add funds
CREATE OR REPLACE FUNCTION deposit_funds(arg_amount NUMERIC, arg_description TEXT)
RETURNS VOID AS $$
DECLARE
    v_user_id INT;
    v_user_email TEXT;
BEGIN
    v_user_email := LOWER(auth.jwt() ->> 'email');
    SELECT id INTO v_user_id FROM users WHERE LOWER(email) = v_user_email;
    
    IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
    IF arg_amount <= 0 THEN RAISE EXCEPTION 'Invalid amount'; END IF;

    IF EXISTS (SELECT 1 FROM wallets WHERE user_id = v_user_id) THEN
        UPDATE wallets SET balance = balance + arg_amount WHERE user_id = v_user_id;
    ELSE
        INSERT INTO wallets (user_id, balance, held_balance) 
        VALUES (v_user_id, arg_amount, 0);
    END IF;
    
    INSERT INTO transactions (user_id, type, amount, description)
    VALUES (v_user_id, 'deposit', arg_amount, arg_description);

    INSERT INTO notifications (user_id, title, message, type)
    VALUES (v_user_id, 'เติมเงินสำเร็จ', 'เติมเงินจำนวน ฿' || arg_amount || ' เข้าสู่กระเป๋าเงินของคุณแล้ว', 'wallet');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 5. WITHDRAW: Securely remove funds
CREATE OR REPLACE FUNCTION withdraw_funds(arg_amount NUMERIC, arg_description TEXT)
RETURNS VOID AS $$
DECLARE
    v_user_id INT;
    v_user_email TEXT;
    v_balance NUMERIC;
BEGIN
    v_user_email := LOWER(auth.jwt() ->> 'email');
    SELECT id INTO v_user_id FROM users WHERE LOWER(email) = v_user_email;
    
    IF v_user_id IS NULL THEN RAISE EXCEPTION 'Authentication required'; END IF;
    
    SELECT balance INTO v_balance FROM wallets WHERE user_id = v_user_id FOR UPDATE;
    IF v_balance IS NULL OR v_balance < arg_amount THEN RAISE EXCEPTION 'Insufficient balance'; END IF;

    UPDATE wallets SET balance = balance - arg_amount WHERE user_id = v_user_id;
    
    INSERT INTO transactions (user_id, type, amount, description)
    VALUES (v_user_id, 'withdraw', -arg_amount, arg_description);

    INSERT INTO notifications (user_id, title, message, type)
    VALUES (v_user_id, 'ถอนเงินสำเร็จ', 'ถอนเงินจำนวน ฿' || arg_amount || ' จากกระเป๋าเงินของคุณแล้ว', 'wallet');
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
