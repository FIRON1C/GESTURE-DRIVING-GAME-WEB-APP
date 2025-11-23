# 🎮 Gesture Driving Game - Web Edition

A browser-based driving game controlled by hand gestures using MediaPipe Hands! Dodge traffic by showing different numbers of fingers to change lanes.

## 🎯 Features

- **Hand Gesture Control**: Use 2, 3, or 4 fingers to control lane changes
- **MediaPipe Integration**: Real-time hand tracking and finger counting
- **Smooth Gameplay**: 60 FPS game loop with smooth animations
- **Responsive Design**: Works on desktop and mobile devices
- **Fallback Controls**: Keyboard controls available if camera isn't accessible

## 🕹️ How to Play

### Hand Gestures
- ✌️ **2 Fingers** = Move to LEFT lane
- 🤟 **3 Fingers** = Move to MIDDLE lane
- 🖖 **4 Fingers** = Move to RIGHT lane

### Keyboard Controls (Fallback)
- **A / ←** = Move left
- **D / →** = Move right
- **S / ↓** = Brake
- **SPACE** = Start/Restart game
- **ESC** = Quit to menu

## 🚀 Local Testing

### Method 1: Python HTTP Server
```bash
cd web
python -m http.server 8000
```
Then open `http://localhost:8000` in your browser.

### Method 2: VS Code Live Server
1. Install "Live Server" extension in VS Code
2. Right-click `index.html`
3. Select "Open with Live Server"

### Method 3: Node.js HTTP Server
```bash
cd web
npx http-server -p 8000
```

**Important**: The game requires a local server due to camera/MediaPipe security restrictions. Simply opening `index.html` won't work.

## 🌐 Deployment Options

### Option 1: GitHub Pages (Recommended)

1. **Create a new repository** or use existing one
2. **Push the web folder** to your repository:
   ```bash
   cd web
   git init
   git add .
   git commit -m "Add web game"
   git branch -M main
   git remote add origin https://github.com/YOUR-USERNAME/YOUR-REPO.git
   git push -u origin main
   ```
3. **Enable GitHub Pages**:
   - Go to repository Settings
   - Navigate to Pages section
   - Select `main` branch and `/root` folder
   - Click Save
4. **Access your game** at: `https://YOUR-USERNAME.github.io/YOUR-REPO/`

### Option 2: Netlify

1. Go to [netlify.com](https://netlify.com)
2. Sign up/Login
3. Drag and drop the `web` folder
4. Your game is live instantly!

**Or use Netlify CLI:**
```bash
npm install -g netlify-cli
cd web
netlify deploy --prod
```

### Option 3: Vercel

1. Install Vercel CLI:
   ```bash
   npm install -g vercel
   ```
2. Deploy:
   ```bash
   cd web
   vercel
   ```
3. Follow the prompts to deploy

### Option 4: Cloudflare Pages

1. Go to [pages.cloudflare.com](https://pages.cloudflare.com)
2. Connect your GitHub repository
3. Set build settings:
   - Build command: (leave empty)
   - Build output directory: `/`
4. Deploy!

## 📱 Browser Compatibility

- ✅ Chrome/Edge (Recommended)
- ✅ Firefox
- ✅ Safari (iOS 14+)
- ✅ Mobile browsers with camera access

**Note**: Camera permission is required for gesture control.

## 🔧 Technical Details

### Technologies Used
- **MediaPipe Hands** - Hand landmark detection
- **HTML5 Canvas** - Game rendering
- **Vanilla JavaScript** - Game logic
- **CSS3** - Styling and animations

### File Structure
```
web/
├── index.html      # Main HTML structure
├── style.css       # Game styling
├── game.js         # Game logic and MediaPipe integration
└── README.md       # This file
```

### Performance
- Runs at 60 FPS
- Low latency gesture recognition
- Optimized for smooth gameplay

## 🎓 Game Mechanics

- **Speed Control**: Car automatically moves forward, use brake to slow down
- **Lane Changing**: Smooth interpolation between lanes
- **NPC Vehicles**: Random spawning with collision detection
- **Scoring**: Track time survived and vehicles dodged
- **Collision**: Game ends when you hit another vehicle

## 🐛 Troubleshooting

### Camera Not Working
- Ensure camera permissions are granted
- Check if another app is using the camera
- Try using HTTPS (required for camera access)
- Use keyboard controls as fallback

### Game Not Loading
- Make sure you're using a local server (not `file://`)
- Check browser console for errors
- Ensure JavaScript is enabled

### Poor Performance
- Close other browser tabs
- Reduce browser zoom level
- Use Chrome/Edge for best performance

## 📄 License

This project is open source. Feel free to modify and distribute.

## 👨‍💻 Credits

Original Python version: [FIRON1C/GESTURE-DRIVING-GAME_](https://github.com/FIRON1C/GESTURE-DRIVING-GAME_)

Web version created with MediaPipe Hands and HTML5 Canvas.

---

**Enjoy the game! 🎮🚗**
