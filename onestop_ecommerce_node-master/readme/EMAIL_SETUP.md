# Email Configuration Guide

This guide explains how to configure email functionality for OTP verification and other email notifications.

## Environment Variables

Add the following variables to your `.env` file:

```env
# SMTP Configuration
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=your-app-password
SMTP_FROM=noreply@onestop.com

# OTP Configuration
OTP_EXPIRY_MINUTES=10
```

## Gmail Setup

### Step 1: Enable 2-Factor Authentication
1. Go to your Google Account settings
2. Navigate to Security
3. Enable 2-Step Verification

### Step 2: Generate App Password
1. Go to [Google Account App Passwords](https://myaccount.google.com/apppasswords)
2. Select "Mail" and "Other (Custom name)"
3. Enter "OneStop Ecommerce" as the name
4. Click "Generate"
5. Copy the 16-character password (no spaces)
6. Use this password in `SMTP_PASSWORD` in your `.env` file

### Step 3: Configure .env
```env
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@gmail.com
SMTP_PASSWORD=abcd efgh ijkl mnop  # Remove spaces: abcdefghijklmnop
SMTP_FROM=your-email@gmail.com
```

## Other Email Providers

### Outlook/Hotmail
```env
SMTP_HOST=smtp-mail.outlook.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@outlook.com
SMTP_PASSWORD=your-password
```

### Yahoo Mail
```env
SMTP_HOST=smtp.mail.yahoo.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-email@yahoo.com
SMTP_PASSWORD=your-app-password
```

### SendGrid
```env
SMTP_HOST=smtp.sendgrid.net
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=apikey
SMTP_PASSWORD=your-sendgrid-api-key
```

### AWS SES
```env
SMTP_HOST=email-smtp.us-east-1.amazonaws.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=your-aws-access-key-id
SMTP_PASSWORD=your-aws-secret-access-key
```

## Testing Email Configuration

After configuring your SMTP settings, restart your server. The email service will automatically verify the connection on startup.

Check your server logs for:
- `EmailService: SMTP connection verified successfully` ✅
- `EmailService: SMTP connection failed: ...` ❌

## Email Templates

Email templates are stored in the `emailTemplates/` folder:

- `emailVerification.html` - Initial OTP email during registration
- `otpResend.html` - Resend OTP email

You can customize these templates as needed. Variables are replaced using `{{variable_name}}` syntax.

## Email Logging

All sent emails are automatically logged in the `EmailLog` collection for tracking purposes. This includes:
- Email address
- Subject
- Status (PENDING, SENT, FAILED, BOUNCED)
- Template used
- Timestamp
- Error messages (if failed)

## Troubleshooting

### Email Not Sending

1. **Check SMTP credentials**: Ensure `SMTP_USER` and `SMTP_PASSWORD` are correct
2. **Check firewall**: Ensure port 587 is not blocked
3. **Check logs**: Look for error messages in server logs
4. **Test connection**: The service verifies connection on startup

### Gmail "Less Secure App" Error

Gmail no longer supports "Less Secure Apps". You must:
1. Enable 2-Factor Authentication
2. Generate an App Password
3. Use the App Password (not your regular password)

### OTP Not Received

1. Check spam/junk folder
2. Verify email address is correct
3. Check email logs in database (`EmailLog` collection)
4. Verify SMTP configuration is correct

## Development Mode

If SMTP is not configured, the system will:
- Still create OTP records
- Log email sending attempts
- Mark emails as "FAILED" in EmailLog
- Continue functioning (OTP can be verified manually if needed)

This allows development without email setup, but emails won't actually be sent.

## Production Recommendations

1. **Use a dedicated email service**: SendGrid, AWS SES, or Mailgun
2. **Set up SPF/DKIM records**: For better email deliverability
3. **Monitor email logs**: Check `EmailLog` collection regularly
4. **Set up email alerts**: For failed email sends
5. **Rate limiting**: Consider implementing rate limits for OTP requests

