# Quick Start Guide

## ✅ Your Setup is Complete!

Your MongoDB connection is working! Here's what you need to know:

## 🚀 Running the Application

### 1. Start the Development Server

```bash
npm run dev
```

### 2. Open Your Browser

Navigate to: [http://localhost:3000](http://localhost:3000)

### 3. Sign Up

- Go to `/signup`
- Create an account
- This will automatically create the `users` collection in MongoDB

### 4. Start Creating Mindmaps!

- After signing up, you'll be redirected to the main canvas
- Type a question in the query bar
- Your first chain will be created automatically
- This creates the `chains` collection in MongoDB

## 📝 Important Notes

### MongoDB Collections (Auto-Created)

**No migrations needed!** Collections are created automatically:

- `users` collection → Created when you sign up
- `chains` collection → Created when you create your first chain

### Database Connection

Your MongoDB URI is configured in `.env`:
```
MONGODB_URI=mongodb+srv://...@s3cura.aux7axr.mongodb.net/mindmap
```

### Test Connection Anytime

```bash
npm run test:db
```

## 🔧 Available Commands

```bash
# Start development server
npm run dev

# Test database connection
npm run test:db

# Build for production
npm run build

# Start production server
npm start

# Run linter
npm run lint
```

## 📚 Next Steps

1. ✅ MongoDB connection verified
2. ✅ Environment variables set
3. 🚀 **Start the app**: `npm run dev`
4. 🎨 **Sign up and create your first mindmap!**

## 🆘 Troubleshooting

### If the app doesn't start:
- Check that MongoDB connection is working: `npm run test:db`
- Verify Gemini API key is set in `.env`
- Check terminal for error messages

### If you see database errors:
- Run `npm run test:db` to verify connection
- Check MongoDB Atlas network access settings
- Verify your MongoDB URI is correct

## 📖 More Information

- **Full Setup Guide**: See [SETUP.md](./SETUP.md)
- **Migration Info**: See [MIGRATION_GUIDE.md](./MIGRATION_GUIDE.md)
- **Architecture**: See [README.md](./README.md)

---

**You're all set! Happy mindmapping! 🎉**
