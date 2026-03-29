require('dotenv').config();
const express = require('express');
const crypto = require('crypto');
const cors = require('cors');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const port = process.env.PORT || 3000;

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_KEY
);

app.use(cors());
app.use(express.json());
app.use(express.static(__dirname));

app.get('/', (req, res) => {
  res.sendFile(__dirname + '/frontend-demo.html');
});

function verifySaweriaSignature(body, signature) {
  const { version, id, amount_raw, donator_name, donator_email } = body;
  const message = `${version}${id}${amount_raw}${donator_name}${donator_email}`;
  const hmac = crypto.createHmac('sha256', process.env.SAWERIA_STREAM_KEY);
  hmac.update(message);
  const expectedSignature = hmac.digest('hex');
  return signature === expectedSignature;
}

app.post('/webhook/saweria', async (req, res) => {
  const signature = req.headers['saweria-callback-signature'];
  const body = req.body;

  console.log('Received Saweria webhook:', body);

  if (!verifySaweriaSignature(body, signature)) {
    console.error('Invalid Saweria signature');
    return res.status(401).send('Unauthorized');
  }

  const { id: transaction_id, donator_name, amount_raw, message } = body;
  
  const { data, error } = await supabase
    .from('donations')
    .upsert({
      transaction_id,
      donator_name,
      amount_raw,
      message,
      created_at: new Date().toISOString()
    }, { onConflict: 'transaction_id' });

  if (error) {
    console.error('Error saving donation:', error);
    return res.status(500).send('Database error');
  }

  console.log('Donation saved successfully');
  res.status(200).send('OK');
});

app.get('/api/donations/stats', async (req, res) => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();

  const { data: donations, error: donationsError } = await supabase
    .from('donations')
    .select('amount_raw')
    .gte('created_at', startOfMonth);

  if (donationsError) {
    return res.status(500).json({ error: donationsError.message });
  }

  const totalAmount = donations.reduce((sum, d) => sum + Number(d.amount_raw), 0);

  const { data: milestones, error: milestonesError } = await supabase
    .from('milestones')
    .select('*')
    .order('target_amount', { ascending: true });

  if (milestonesError) {
    return res.status(500).json({ error: milestonesError.message });
  }

  res.json({
    totalAmount,
    milestones: milestones.map(m => ({
      ...m,
      isUnlocked: totalAmount >= m.target_amount,
      progressPercentage: Math.min(100, (totalAmount / m.target_amount) * 100)
    }))
  });
});

app.listen(port, () => {
  console.log(`Donation server running at http://localhost:${port}`);
});
