// api/bagibagi.js
// Webhook handler untuk BagiBagi.co dengan Vercel KV Storage

import { kv } from '@vercel/kv';
const crypto = require('crypto');

// Ganti dengan Webhook Token dari BagiBagi.co
const WEBHOOK_TOKEN = process.env.WEBHOOK_TOKEN || 'gOwyjTifdjwW52S3zdvX77lnbW7D2fKe';

// Fungsi validasi signature
function isValidSignature(body, webhookToken, signature) {
  if (!signature || !webhookToken || webhookToken === 'gOwyjTifdjwW52S3zdvX77lnbW7D2fKe') {
    return true; // Skip validation untuk testing
  }
  
  try {
    const generatedSignature = crypto
      .createHmac('sha256', webhookToken)
      .update(JSON.stringify(body))
      .digest('hex');
    
    return crypto.timingSafeEqual(
      Buffer.from(signature, 'hex'),
      Buffer.from(generatedSignature, 'hex')
    );
  } catch (error) {
    console.error('Signature validation error:', error);
    return false;
  }
}

export default async function handler(req, res) {
  // Enable CORS
  res.setHeader('Access-Control-Allow-Credentials', true);
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,POST,OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, X-BagiBagi-Signature');

  // Handle preflight
  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  try {
    if (req.method === 'POST') {
      const signature = req.headers['x-bagibagi-signature'];
      const body = req.body;

      console.log('📥 Menerima webhook dari BagiBagi.co:', body);

      // Validasi signature
      if (!isValidSignature(body, WEBHOOK_TOKEN, signature)) {
        console.error('❌ Invalid signature!');
        return res.status(401).json({ error: 'Invalid signature' });
      }

      // Format data donasi
      const donation = {
        id: body.transaction_id || `donation-${Date.now()}`,
        name: body.name || 'Anonim',
        amount: body.amount || 0,
        message: body.message || '',
        timestamp: new Date(body.created_at || Date.now()).getTime(),
        mediaUrl: body.mediaShareUrl || ''
      };

      // Simpan ke Vercel KV
      await kv.set('latest_donation', donation);
      
      // Simpan juga ke history (opsional, max 50 donasi)
      const history = await kv.get('donation_history') || [];
      history.unshift(donation);
      if (history.length > 50) {
        history.pop();
      }
      await kv.set('donation_history', history);

      console.log('✅ Donasi berhasil disimpan:', donation);
      
      return res.status(200).json({ 
        success: true, 
        message: 'Donation received and saved',
        donation: donation 
      });

    } else if (req.method === 'GET') {
      // Endpoint untuk test/info
      const latest = await kv.get('latest_donation');
      const history = await kv.get('donation_history') || [];
      
      return res.status(200).json({
        status: 'Webhook endpoint is running!',
        endpoint: '/api/bagibagi',
        method: 'POST',
        latest_donation: latest,
        total_donations: history.length
      });
    }

    return res.status(405).json({ error: 'Method not allowed' });

  } catch (error) {
    console.error('❌ Error processing webhook:', error);
    return res.status(500).json({ 
      error: 'Internal server error', 
      details: error.message 
    });
  }
}