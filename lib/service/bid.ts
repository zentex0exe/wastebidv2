import { supabase } from '../supabase' 

export const bidService = {
  
  async placeBid(listingId: number, bidAmount: number, currentVersion: number) {
    try {
      const { data, error } = await supabase.rpc('place_bid', {
        arg_listing_id: listingId,
        arg_bid_amount: bidAmount,
        arg_current_version: currentVersion
      });

      if (error) {
        console.error("Bid failed:", error.message);
        return { success: false, message: error.message };
      }

      return { success: true, data }; 

    } catch (err: any) {
      console.error("System Error:", err.message);
      return { success: false, message: "Connection error" };
    }
  },

  async getBidLogs(listingId: number) {
    const { data, error } = await supabase
      .from('bid_logs')
      .select(`
        id, amount, action, created_at,
        users ( username )
      `)
      .eq('listing_id', listingId)
      .order('created_at', { ascending: false })
      .limit(10); 

    if (error) {
      console.error("Failed to fetch logs:", error.message);
      throw error;
    }
    return data;
  },

  subscribeToListing(listingId: number, onUpdate: (newListingData: any) => void) {
    const channel = supabase
      .channel(`auction-room-${listingId}`)
      .on(
        'postgres_changes',
        { 
          event: 'UPDATE', 
          schema: 'public', 
          table: 'waste_listings', 
          filter: `id=eq.${listingId}` 
        },
        (payload) => {
          onUpdate(payload.new); 
        }
      )
      .subscribe();

    return channel; 
  }
}