#!/usr/bin/env python3
"""Send one bounded pulse using the user's existing EQ firmware; no firmware upload."""
import argparse
import math
import os
import termios
import time
import tty

parser = argparse.ArgumentParser()
parser.add_argument('--port', required=True)
args = parser.parse_args()
fd = os.open(args.port, os.O_RDWR | os.O_NOCTTY | os.O_NONBLOCK)
try:
    tty.setraw(fd)
    attributes = termios.tcgetattr(fd)
    attributes[4] = termios.B115200
    attributes[5] = termios.B115200
    termios.tcsetattr(fd, termios.TCSANOW, attributes)
    time.sleep(1.8)  # UNO may restart when the serial connection opens.
    for frame in range(90):
        amplitude = math.sin(math.pi * (frame % 20) / 19) ** 2 * 6 if frame < 60 else 0
        bands = [int(math.floor(amplitude * (.3 + .7 * math.cos((x - 15.5) / 32 * math.pi) ** 2) + .5)) for x in range(32)]
        packet = bytes([255, 254, 30] + bands)
        position = 0
        while position < len(packet):
            try:
                position += os.write(fd, packet[position:])
            except BlockingIOError:
                time.sleep(.005)
        time.sleep(.04)
    termios.tcdrain(fd)
    print('Sent 3 amber waves and a zero-height fade tail at 115200 bps. Physical LED visibility requires observation.')
finally:
    os.close(fd)
