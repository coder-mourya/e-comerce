export function wrapInBaseLayout(title: string, innerHtml: string): string {
  const currentYear = new Date().getFullYear();

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    body {
      background-color: #F4F6F9;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
      margin: 0;
      padding: 0;
      width: 100% !important;
      -webkit-text-size-adjust: 100%;
      -ms-text-size-adjust: 100%;
    }
    table {
      border-collapse: collapse;
      mso-table-lspace: 0pt;
      mso-table-rspace: 0pt;
    }
    td {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif;
    }
    a {
      text-decoration: none;
    }
    .button-link:hover {
      background-color: #6b25db !important;
      border-color: #6b25db !important;
    }
  </style>
</head>
<body style="background-color: #F4F6F9; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; margin: 0; padding: 0;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0" style="background-color: #F4F6F9; width: 100%; padding: 40px 0;">
    <tr>
      <td align="center">
        <!-- Centered White Card Container -->
        <table class="container-table" width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 12px; border: 1px solid #e5e7eb; box-shadow: 0 4px 12px rgba(0,0,0,0.05), 0 1px 3px rgba(0,0,0,0.03); overflow: hidden; width: 600px; max-width: 100%;">
          
          <!-- Large Branded Header -->
          <tr>
            <td align="center" style="background-color: #ffffff; padding: 32px 40px 24px 40px; border-bottom: 1px solid #e5e7eb; text-align: center;">
              <table border="0" cellspacing="0" cellpadding="0" style="margin: 0 auto;">
                <tr>
                  <td align="center">
                    <div style="background-color: #f3e8ff; border-radius: 12px; width: 52px; height: 52px; line-height: 52px; text-align: center; margin-bottom: 14px; display: inline-block;">
                      <span style="color: #813bf4; font-size: 26px; font-weight: 900; font-family: sans-serif; display: block; height: 52px; line-height: 52px; text-align: center;">i</span>
                    </div>
                  </td>
                </tr>
                <tr>
                  <td align="center">
                    <span style="color: #111827; font-size: 28px; font-weight: 800; letter-spacing: -0.5px; display: block; margin-bottom: 4px;">i-Mag</span>
                    <span style="color: #813bf4; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; display: block;">Loupes & Headlight medical products</span>
                  </td>
                </tr>
              </table>
            </td>
          </tr>
          
          <!-- Content Body -->
          <tr>
            <td style="padding: 40px; background-color: #ffffff;">
              ${innerHtml}
            </td>
          </tr>
          
          <!-- Footer -->
          <tr>
            <td align="center" style="background-color: #F9FAFB; padding: 36px 40px; border-top: 1px solid #e5e7eb; text-align: center;">
              <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #374151;">Need help?</p>
              <p style="margin: 0 0 24px 0; font-size: 13px; color: #6b7280; line-height: 1.5;">Contact your administrator if you need assistance.</p>
              <hr style="border: none; border-top: 1px solid #e5e7eb; margin: 24px 0;" />
              <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 600; color: #4b5563;">&copy; ${currentYear} i-Mag. All rights reserved.</p>
              <p style="margin: 0; font-size: 11px; color: #9ca3af;">This is an automated email. Please do not reply to this message.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `;
}
