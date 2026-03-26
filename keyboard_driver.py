#!/usr/bin/env python3
"""
Macro Keyboard Driver
Device: VID 0x1189, PID 0x8890 (6-button macro pad with rotary encoder)

Uses hidapi to talk to the vendor config interface (usage_page=0xff00, Interface 1)
WITHOUT replacing any drivers. Works on Windows out of the box.

Usage:
    python keyboard_driver.py set button2 f
    python keyboard_driver.py set button1 c --mod ctrl
    python keyboard_driver.py set knob_cw volumeup
    python keyboard_driver.py list-keys
    python keyboard_driver.py list-controls

Install dependencies:
    pip install hidapi
"""

import sys
import time
import argparse
import hid

# Device identifiers
VENDOR_ID  = 0x1189
PRODUCT_ID = 0x8890

# Control IDs - what the firmware calls each physical input
CONTROLS = {
    'button1':    0x01,
    'button2':    0x02,
    'button3':    0x03,
    'button4':    0x04,
    'button5':    0x05,
    'button6':    0x06,
    'knob_cw':    0x0d,  # Clockwise rotation
    'knob_ccw':   0x0e,  # Counter-clockwise rotation
    'knob_click': 0x0f,  # Knob press
}

# Modifier key flags (can be combined with bitwise OR)
MODIFIERS = {
    'none':          0x00,
    'ctrl':          0x01,
    'shift':         0x02,
    'alt':           0x04,
    'gui':           0x08,  # Windows/Command key
    'ctrl_shift':    0x03,
    'ctrl_alt':      0x05,
    'ctrl_shift_alt':0x07,
}

# USB HID keycodes - these are standardized values in the HID spec,
# not ASCII. E.g. 'f' = 0x09, not ord('f') = 0x66.
KEYCODES = {
    # Letters
    'a': 0x04, 'b': 0x05, 'c': 0x06, 'd': 0x07, 'e': 0x08, 'f': 0x09,
    'g': 0x0a, 'h': 0x0b, 'i': 0x0c, 'j': 0x0d, 'k': 0x0e, 'l': 0x0f,
    'm': 0x10, 'n': 0x11, 'o': 0x12, 'p': 0x13, 'q': 0x14, 'r': 0x15,
    's': 0x16, 't': 0x17, 'u': 0x18, 'v': 0x19, 'w': 0x1a, 'x': 0x1b,
    'y': 0x1c, 'z': 0x1d,
    # Numbers
    '1': 0x1e, '2': 0x1f, '3': 0x20, '4': 0x21, '5': 0x22,
    '6': 0x23, '7': 0x24, '8': 0x25, '9': 0x26, '0': 0x27,
    # Special keys
    'enter': 0x28, 'escape': 0x29, 'backspace': 0x2a, 'tab': 0x2b,
    'space': 0x2c, 'minus': 0x2d, 'equal': 0x2e, 'leftbrace': 0x2f,
    'rightbrace': 0x30, 'backslash': 0x31, 'semicolon': 0x33,
    'apostrophe': 0x34, 'grave': 0x35, 'comma': 0x36, 'dot': 0x37,
    'slash': 0x38, 'capslock': 0x39,
    # Function keys
    'f1': 0x3a, 'f2': 0x3b, 'f3': 0x3c, 'f4': 0x3d, 'f5': 0x3e, 'f6': 0x3f,
    'f7': 0x40, 'f8': 0x41, 'f9': 0x42, 'f10': 0x43, 'f11': 0x44, 'f12': 0x45,
    # Navigation
    'printscreen': 0x46, 'scrolllock': 0x47, 'pause': 0x48,
    'insert': 0x49, 'home': 0x4a, 'pageup': 0x4b, 'delete': 0x4c,
    'end': 0x4d, 'pagedown': 0x4e, 'right': 0x4f, 'left': 0x50,
    'down': 0x51, 'up': 0x52,
    # Media
    'mute': 0x7f, 'volumeup': 0x80, 'volumedown': 0x81,
}


def find_config_interface():
    """Find the vendor config HID interface (usage_page=0xff00)."""
    for d in hid.enumerate(VENDOR_ID, PRODUCT_ID):
        if d['usage_page'] == 0xff00:
            return d['path']
    return None


def build_report(data):
    """
    Build a 64-byte HID output report.

    The device's HID report descriptor defines Report ID = 0x03 and a
    64-byte output report. hidapi requires the first byte of every write
    to be the Report ID, followed by the payload padded to 64 bytes.
    Total write size = 64 bytes (hidapi adds the report ID implicitly on
    some platforms, but on Windows we include it directly in the buffer).
    """
    payload = bytearray(64)
    for i, b in enumerate(data):
        payload[i] = b
    return bytes(payload)


# The 4 commands the firmware understands:

def cmd_init():
    """Wake up config mode."""
    return build_report([0x03, 0xa1, 0x01, 0x00])

def cmd_query(control_id):
    """Ask the device what a control is currently mapped to."""
    return build_report([0x03, control_id, 0x11, 0x01, 0x00])

def cmd_set(control_id, modifier, keycode):
    """Tell the device to map a control to a key+modifier combo."""
    return build_report([0x03, control_id, 0x11, 0x01, 0x01, modifier, keycode])

def cmd_save():
    """Save the new mapping to the device's flash (persists after unplug)."""
    return build_report([0x03, 0xaa, 0xaa, 0x00])


def configure_key(control, key, modifier='none'):
    """Open the config interface and program one control."""
    config_path = find_config_interface()
    if not config_path:
        print(f'Error: Device not found (VID={VENDOR_ID:#06x} PID={PRODUCT_ID:#06x})')
        return False

    if control not in CONTROLS:
        print(f"Error: Unknown control '{control}'")
        print(f"Valid controls: {', '.join(CONTROLS)}")
        return False

    if key not in KEYCODES:
        print(f"Error: Unknown key '{key}'")
        print(f"Valid keys: {', '.join(sorted(KEYCODES))}")
        return False

    if modifier not in MODIFIERS:
        print(f"Error: Unknown modifier '{modifier}'")
        print(f"Valid modifiers: {', '.join(MODIFIERS)}")
        return False

    control_id = CONTROLS[control]
    keycode    = KEYCODES[key]
    mod        = MODIFIERS[modifier]

    h = hid.device()
    try:
        h.open_path(config_path)
        h.set_nonblocking(1)

        for pkt in [cmd_init(), cmd_query(control_id), cmd_set(control_id, mod, keycode), cmd_save()]:
            h.write(pkt)
            time.sleep(0.01)

        mod_str = f' + {modifier}' if modifier != 'none' else ''
        print(f'Configured {control} -> {key}{mod_str}')
        return True

    except Exception as e:
        print(f'Error: {e}')
        return False
    finally:
        h.close()


def list_keys():
    letters  = sorted(k for k in KEYCODES if len(k) == 1 and k.isalpha())
    numbers  = sorted(k for k in KEYCODES if len(k) == 1 and k.isdigit())
    fkeys    = sorted((k for k in KEYCODES if k.startswith('f') and k[1:].isdigit()), key=lambda x: int(x[1:]))
    special  = sorted(k for k in KEYCODES if k not in letters and k not in numbers and k not in fkeys)

    print('Available keys:\n')
    print(f'  Letters  : {" ".join(letters)}')
    print(f'  Numbers  : {" ".join(numbers)}')
    print(f'  Function : {" ".join(fkeys)}')
    print(f'  Special  : {" ".join(special)}')
    print(f'\nAvailable modifiers: {", ".join(MODIFIERS)}')


def list_controls():
    print('Available controls:\n')
    for name, ctrl_id in CONTROLS.items():
        print(f'  {name:12} (0x{ctrl_id:02x})')


def main():
    parser = argparse.ArgumentParser(
        description='Macro Keyboard Driver - program your 6-key macro pad',
        formatter_class=argparse.RawDescriptionHelpFormatter,
        epilog="""
Examples:
  %(prog)s set button2 f               # Set button 2 to 'f'
  %(prog)s set button1 c --mod ctrl    # Set button 1 to Ctrl+C
  %(prog)s set knob_cw volumeup        # Clockwise knob = volume up
  %(prog)s set knob_click enter        # Knob press = Enter
  %(prog)s list-keys                   # Show all available keys
  %(prog)s list-controls               # Show all controls
        """
    )
    sub = parser.add_subparsers(dest='command')

    p_set = sub.add_parser('set', help='Map a control to a key')
    p_set.add_argument('control', help='e.g. button1, button2, knob_cw')
    p_set.add_argument('key',     help='e.g. f, enter, f5, volumeup')
    p_set.add_argument('--mod', '-m', default='none', help='e.g. ctrl, shift, alt')

    sub.add_parser('list-keys',     help='List all available keys and modifiers')
    sub.add_parser('list-controls', help='List all available controls')

    args = parser.parse_args()

    if args.command == 'set':
        sys.exit(0 if configure_key(args.control, args.key, args.mod) else 1)
    elif args.command == 'list-keys':
        list_keys()
    elif args.command == 'list-controls':
        list_controls()
    else:
        parser.print_help()


if __name__ == '__main__':
    main()
