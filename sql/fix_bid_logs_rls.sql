-- Fix: Allow everyone (or at least authenticated users) to see all bid logs
-- so that the owner of the listing can see who bid on their item.

-- Drop any restrictive SELECT policy if it exists
DROP POLICY IF EXISTS "Enable read access for all users" ON "public"."bid_logs";
DROP POLICY IF EXISTS "Users can view their own bids" ON "public"."bid_logs";
DROP POLICY IF EXISTS "Users can view bids on their listings" ON "public"."bid_logs";
DROP POLICY IF EXISTS "Anyone can view bid logs" ON "public"."bid_logs";

-- Create a new policy that allows anyone to read bid logs
CREATE POLICY "Anyone can view bid logs" 
ON "public"."bid_logs"
FOR SELECT 
USING (true);
