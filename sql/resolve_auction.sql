CREATE OR REPLACE FUNCTION resolve_auction(arg_listing_id INT)
RETURNS VOID AS $body$
DECLARE
    v_listing RECORD;
BEGIN
    SELECT * INTO v_listing FROM waste_listings WHERE id = arg_listing_id FOR UPDATE;
    
    IF NOT FOUND THEN RAISE EXCEPTION 'Listing not found'; END IF;
    IF v_listing.status != 'open' THEN RAISE EXCEPTION 'Listing already resolved'; END IF;
    IF v_listing.end_time > NOW() THEN RAISE EXCEPTION 'Auction is still active'; END IF;
    
    IF v_listing.current_bidder_id IS NULL THEN
        -- If no one bids, cancel the auction
        UPDATE waste_listings SET status = 'cancelled' WHERE id = arg_listing_id;
        
        -- Notify the owner
        INSERT INTO notifications (user_id, title, message, type)
        VALUES (v_listing.owner_id, 'การประมูลถูกยกเลิก', 'การประมูลสินค้า ' || v_listing.title || ' สิ้นสุดลงโดยไม่มีผู้เสนอราคา', 'system');
    ELSE
        UPDATE wallets 
        SET held_balance = GREATEST(held_balance - v_listing.current_price, 0) 
        WHERE user_id = v_listing.current_bidder_id;
        
        INSERT INTO wallets (user_id, balance, held_balance)
        VALUES (v_listing.owner_id, 0, v_listing.current_price)
        ON CONFLICT (user_id)
        DO UPDATE SET held_balance = COALESCE(wallets.held_balance, 0) + v_listing.current_price;
        
        UPDATE waste_listings 
        SET status = 'sold', payment_status = 'escrow' 
        WHERE id = arg_listing_id;
        
        INSERT INTO transactions (user_id, type, amount, description)
        VALUES (v_listing.current_bidder_id, 'purchase', -v_listing.current_price, 'Auction Won: ' || v_listing.title);
        
        INSERT INTO transactions (user_id, type, amount, description)
        VALUES (v_listing.owner_id, 'escrow_hold', v_listing.current_price, 'Escrow Hold: ' || v_listing.title);
        
        INSERT INTO notifications (user_id, title, message, type)
        VALUES (v_listing.owner_id, 'การประมูลสำเร็จ!', 'สินค้า ' || v_listing.title || ' ของคุณมีผู้ชนะการประมูล เงินถูกเก็บไว้ในระบบคนกลาง', 'won');
        
        INSERT INTO notifications (user_id, title, message, type)
        VALUES (v_listing.current_bidder_id, 'คุณชนะการประมูล!', 'คุณชนะการประมูลสินค้า ' || v_listing.title || ' กรุณากดยืนยันเมื่อได้รับสินค้า', 'won');
    END IF;
END;
$body$ LANGUAGE plpgsql SECURITY DEFINER;
