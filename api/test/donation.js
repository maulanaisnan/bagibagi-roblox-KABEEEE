// api/test/donation.js
// Endpoint untuk test donasi manual (development only)

import { kv } from '@vercel/kv';

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { name, amount, message } = req.body;

    const testDonation = {
      id: `test-${Date.now()}`,
      name: name || 'Test User',
      amount: amount || 10000,
      message: message || 'This is a test donation! 🎉',
      timestamp: Date.now(),
      mediaUrl: ''
    };

    // Simpan ke Vercel KV
    await kv.set('latest_donation', testDonation);
    
    // Simpan ke history
    const history = await kv.get('donation_history') || [];
    history.unshift(testDonation);
    if (history.length > 50) {
      history.pop();
    }
    await kv.set('donation_history', history);

    console.log('✅ Test donation created:', testDonation);

    return res.status(200).json({ 
      success: true, 
      message: 'Test donation created',
      donation: testDonation 
    });

  } catch (error) {
    console.error('Error creating test donation:', error);
    return res.status(500).json({ 
      error: 'Internal server error',
      details: error.message 
    });
  }
}