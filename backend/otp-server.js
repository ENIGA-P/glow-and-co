const express = require('express');
const nodemailer = require('nodemailer');
const cors = require('cors');
const bodyParser = require('body-parser');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const otpStore = {}; // { email: { otp, expires } }

app.post('/send-otp', async (req, res) => {
  const { email } = req.body;
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const expires = Date.now() + 5 * 60 * 1000; // 5 minutes

  otpStore[email] = { otp, expires };

  // Configure your email
  let transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: 'enigapalanisamy29@gmail.com', // your Gmail address
      pass: 'gksetpalvtizvvwb' // 16-character app password, no spaces
    }
  });

  try {
    await transporter.sendMail({
      from: 'enigapalanisamy29@gmail.com',
      to: email,
      subject: 'Your OTP Code',
      text: `Your OTP is: ${otp}. It expires in 5 minutes.`
    });
    res.json({ success: true });
  } catch (err) {
    res.json({ success: false, message: 'Failed to send email.' });
  }
});

app.post('/verify-otp', (req, res) => {
  const { email, otp } = req.body;
  const record = otpStore[email];
  if (record && record.otp === otp && Date.now() < record.expires) {
    delete otpStore[email];
    res.json({ success: true });
  } else {
    res.json({ success: false, message: 'Invalid or expired OTP' });
  }
});

app.listen(3001, () => console.log('OTP server running on port 3001'));
