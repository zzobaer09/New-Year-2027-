# Midnight Sky 2027

## Why This Project Exists

Midnight Sky 2027 is a personal New Year experience designed to turn the final moments of 2026 into something warm, joyful, and memorable. It brings together a live countdown, a luminous midnight landscape, fireworks, shared memories, music, and a keepsake letter in one interactive celebration.

The project is less about a traditional website and more about creating a feeling: beginning 2027 with wonder, nostalgia, and a moment worth sharing with someone special.

## What Is Inside

### A Live Midnight Countdown

The experience counts down to January 1, 2027, and moves naturally into the celebration when midnight arrives.

### A Cinematic Sky

An animated midnight scene combines a moonlit landscape, glowing stars, realistic fireworks, and a final New Year message across the sky.

### The Memory Star Game

After the countdown, visitors enter a constellation-style game. Glowing stars lead to personal memories, while quieter stars are empty decoys. As each memory is found, the constellation gradually becomes more challenging.

### A Collection of Memories

Every discovered memory reveals a photograph paired with a short caption or date. The memories are presented in a shuffled order, making each visit feel personal and discovery-led.

### Music and Atmosphere

The experience includes a looping soundtrack and sound effects for fireworks, memory discoveries, decoy stars, and the finale. The first interaction unlocks audio for smooth playback on mobile browsers.

### The Keepsake Finale

After every memory has been found, the sky reveals a sealed New Year envelope. Opening it unfolds a personal letter and a closing moment for 2027.

## What to Expect on the Hosted Link

The hosted experience begins with a simple introduction and asks the visitor to enter the moment.

**For the best experience:**

- Rotate a mobile phone to landscape orientation.
- Allow sound or remain within the browser's interactive view.
- Tap, explore, and follow the glowing stars.
- Keep the screen open as the countdown approaches midnight.
- Give the experience a few seconds to load the visual and audio assets.

On desktop, the experience adapts to the available screen size. On mobile, portrait orientation is intentionally paused so the artwork and animations remain readable in landscape.

Audio and fullscreen controls are available while exploring. The celebration can be replayed after reaching the star game or finale.

The memory photographs are presented through an in-app protected viewing experience with short-lived access and additional browser deterrents. Those measures are intended to discourage casual copying or direct viewing, but no browser-based protection can guarantee that a determined person will never capture a screen.

## Technical Overview

Midnight Sky 2027 is built as a responsive web experience using:

- **React and TypeScript** for the interface and application flow
- **HTML5 Canvas** for the sky, stars, fireworks, reflections, and finale animations
- **Vite** for the frontend build and development experience
- **Express** for application serving and protected media delivery
- **Web Audio and HTML audio** for music and interactive sound effects
- **Responsive CSS and Tailwind-style utilities** for mobile, tablet, desktop, and short-screen layouts

The application uses a staged experience rather than a conventional page flow. It transitions from introduction to countdown, fireworks, instructions, memory discovery, and the envelope finale while maintaining a single full-screen atmosphere.

Canvas rendering is isolated from React's component updates so the sky animation can run smoothly through a dedicated animation loop. The mobile experience also includes landscape detection, fullscreen support, visibility handling, and touch-friendly interaction.

Protected memory delivery is handled separately from the visible website experience. The server restricts media access to the application, uses short-lived authorization, validates requested media, and applies request limits. The private photographs are never presented as ordinary downloadable website assets.
