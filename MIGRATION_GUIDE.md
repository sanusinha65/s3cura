# MongoDB Setup & Migration Guide

## Important: MongoDB Doesn't Need Migrations!

Unlike SQL databases, MongoDB **doesn't require migrations**. Collections (tables) are created automatically when you first insert data. This means:

✅ **No migration files needed**  
✅ **No schema migration scripts**  
✅ **Collections are created on-the-fly**

## Quick Setup Steps

### 1. Verify Your MongoDB URI

Your `.env.local` file should have:
```env
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/mindmap?retryWrites=true&w=majority
```

**Important**: Make sure the database name (`mindmap`) is in the URI before the `?`.

### 2. Test Database Connection

Run the test script to verify your connection:

```bash
npm run test:db
```

This will:
- ✅ Test MongoDB connection
- ✅ Verify database operations work
- ✅ Create a test collection (then delete it)

### 3. Start the Application

```bash
npm run dev
```

The first time you:
- **Sign up** → Creates the `users` collection automatically
- **Create a chain** → Creates the `chains` collection automatically

## What Happens Automatically

When you first use the app:

1. **User Registration** (`/api/auth/register`)
   - Creates `users` collection
   - Inserts first user document

2. **Create Chain** (when you submit first query)
   - Creates `chains` collection
   - Inserts first chain document

3. **Indexes** are created automatically by Mongoose models:
   - `users` collection: Indexes on `userId` and `email`
   - `chains` collection: Compound index on `userId` + `chainId`

## Manual Database Operations (Optional)

If you want to manually check or manage your database:

### Using MongoDB Compass (GUI)
1. Download [MongoDB Compass](https://www.mongodb.com/products/compass)
2. Connect using your MongoDB URI
3. Browse collections and documents

### Using MongoDB Shell (mongosh)
```bash
# Connect to your database
mongosh "your-mongodb-uri"

# List databases
show dbs

# Use mindmap database
use mindmap

# List collections
show collections

# View users
db.users.find().pretty()

# View chains
db.chains.find().pretty()
```

## Troubleshooting

### Connection Error
If `npm run test:db` fails:

1. **Check MongoDB URI format:**
   ```
   mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority
   ```

2. **For MongoDB Atlas:**
   - Verify network access allows your IP (or 0.0.0.0/0 for development)
   - Check database user has read/write permissions
   - Verify password is correct (no special characters need encoding)

3. **For Local MongoDB:**
   - Ensure MongoDB service is running
   - Check if port 27017 is accessible
   - Verify connection string: `mongodb://localhost:27017/mindmap`

### Collections Not Created
- Collections are only created when you insert data
- Make sure to sign up or create a chain first
- Check browser console and server logs for errors

### Index Creation
- Indexes are created automatically by Mongoose
- If you need to recreate indexes:
  ```bash
  # In MongoDB shell
  use mindmap
  db.users.createIndex({ userId: 1 }, { unique: true })
  db.users.createIndex({ email: 1 }, { unique: true })
  db.chains.createIndex({ userId: 1, chainId: 1 }, { unique: true })
  ```

## Next Steps

1. ✅ Run `npm run test:db` to verify connection
2. ✅ Start the app: `npm run dev`
3. ✅ Sign up at `/signup`
4. ✅ Create your first mindmap!

That's it! No migrations needed. 🎉
