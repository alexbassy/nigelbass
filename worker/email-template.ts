const sans = "-apple-system,BlinkMacSystemFont,'Segoe UI',sans-serif";

export const fieldTemplate = `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 8px;">
  <tr>
    <td style="padding:16px 18px;background:#ebf5fa;border-radius:12px;">
      <p style="margin:0 0 4px;font-family:${sans};font-size:13px;line-height:1.4;font-weight:500;color:#3d537b;">{{label}}</p>
      <p style="margin:0;font-family:${sans};font-size:16px;line-height:1.5;letter-spacing:-0.01em;color:#171717;white-space:pre-wrap;">{{value}}</p>
    </td>
  </tr>
</table>`;

export const emailTemplate = `<!DOCTYPE html>
<html lang="en-GB">
  <body style="margin:0;padding:0;background:#fcfcfc;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#fcfcfc;padding:40px 20px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;">
            <tr>
              <td style="padding:0 4px 24px;">
                <p style="margin:0;font-family:${sans};font-size:18px;line-height:1.3;font-weight:600;letter-spacing:-0.02em;">
                  <span style="color:#344974;">Nigel Bass</span> <span style="color:#0b6aa2;">Plumbing &amp; Heating</span>
                </p>
                <p style="margin:8px 0 0;font-family:${sans};font-size:15px;line-height:1.4;font-weight:500;color:#171717;">New message from the website</p>
              </td>
            </tr>
            <tr>
              <td>
                {{fields}}
              </td>
            </tr>
            <tr>
              <td style="padding:16px 4px 0;">
                <p style="margin:0;font-family:${sans};font-size:13px;line-height:1.5;color:#3d537b;">Reply to this email to answer them.</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

export const fillTemplate = (
  template: string,
  values: Record<string, string>
) =>
  template.replace(/\{\{(\w+)\}\}/g, (token, key: string) =>
    Object.hasOwn(values, key) ? values[key] : token
  );
