// api/donations/latest.js
// Endpoint untuk Roblox mengambil donasi terbaru

import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const lastCheck = parseInt(req.query.since) || 0;
    
    // Ambil donasi terbaru dari KV storage
    const latestDonation = await kv.get('latest_donation');
    
    if (!latestDonation) {
      return res.status(200).json({
        success: true,
        donation: null,
        timestamp: Date.now()
      });
    }

    // Cek apakah donasi lebih baru dari lastCheck
    const donation = latestDonation;
    const isNew = donation.timestamp > lastCheck;

    return res.status(200).json({
      success: true,
      donation: isNew ? donation : null,
      timestamp: Date.now()
    });

  } catch (error) {
    console.error('Error fetching donation:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: error.message 
    });
  }
}