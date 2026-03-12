import http.server
import socketserver
import socket
import sys

PORT = 8000

def get_ip():
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        # doesn't even have to be reachable
        s.connect(('10.255.255.255', 1))
        IP = s.getsockname()[0]
    except Exception:
        IP = '127.0.0.1'
    finally:
        s.close()
    return IP

ip = get_ip()
url = f"http://{ip}:{PORT}"

print("="*50)
print(f"🚀 SERVER IS RUNNING!")
print(f"1. Make sure your phone and PC are on the same WiFi network.")
print(f"2. Open your phone's camera and scan the QR code below, OR")
print(f"3. Open your phone's browser and go directly to: {url}")
print("="*50)
print("\n")

try:
    import qrcode
    qr = qrcode.QRCode()
    qr.add_data(url)
    qr.make(fit=True)
    qr.print_ascii()
except ImportError:
    print("⚠️  To see the QR code right here in the terminal, run:")
    print("pip install qrcode")
    print("\nAlternatively, you can just type the URL above into your phone's browser.")
    print("\n")

print(f"Serving files at {url} ... (Press Ctrl+C to stop)")

import time
session_id = str(int(time.time()))

class CustomHandler(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header('X-Session-ID', session_id)
        super().end_headers()

    def log_message(self, format, *args):
        # Suppress logging to keep terminal clean with the QR code
        pass

try:
    with socketserver.TCPServer(("", PORT), CustomHandler) as httpd:
        httpd.serve_forever()
except KeyboardInterrupt:
    print("\nServer stopped.")
    sys.exit(0)
