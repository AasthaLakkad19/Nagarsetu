
const configured = () => !!process.env.RESEND_API_KEY;

exports.sendMail = async ({ to, subject, text, html }) => {
  if (!configured()) {
    console.error('RESEND_API_KEY is missing. Email not sent.');
    return { sent: false };
  }

  try {
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.MAIL_FROM || 'NagarSetu <onboarding@resend.dev>',
        to,
        subject,
        text,
        html
      })
    });

    const result = await response.json();

    if (!response.ok) {
      console.error('Resend email failed:', result);
      return { sent: false };
    }

    console.log('Email sent successfully:', result.id);
    return { sent: true, id: result.id };

  } catch (error) {
    console.error('Email failed:', error.message);
    return { sent: false };
  }
};
