const nodemailer = require('nodemailer');
require('dotenv').config();

exports.ConexionMail = function () {
  const transporter = nodemailer.createTransport({
    host: 'smtp.protonmail.ch',
    port: 587,
    secure: false, // STARTTLS
    auth: {
      user: process.env.SMTP_USERNAME,
      pass: process.env.SMTP_TOKEN,
    },
  });

  return transporter;
};