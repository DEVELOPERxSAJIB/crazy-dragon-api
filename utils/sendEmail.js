const nodemailer = require("nodemailer");

const emailWithNodemailer = async (options) => {
  try {
    const transporter = nodemailer.createTransport({
      host: process.env.SMTP_HOST,       // smtp-relay.brevo.com
      port: 587,
      secure: false,
      auth: {
        user: process.env.SMTP_USER,
        pass: process.env.SMTP_PASS,
      },
      tls: {
        rejectUnauthorized: false,
      },
    });

    const mailOptions = {
      from: `Crazy Dragon <sajibshikder78971@gmail.com>`,
      to: options.email,
      subject: options.subject,
      html: options.html,
    };

    await transporter.sendMail(mailOptions);

  } catch (error) {
    console.error("Nodemailer Error:", error); 
    throw error;                              
  }
};

module.exports = emailWithNodemailer;
