import mongoose from 'mongoose';

// Constructing the MongoDB connection URI using environment variables
const dbHost = process.env.DBHOST;
const dbUser = process.env.DBUSER;
const dbPassword = process.env.DBPASSWORD;
const dbPort = process.env.DBPORT;

const mongoURI = `mongodb://${dbUser}:${dbPassword}@${dbHost}:${dbPort}/?replicaSet=rs0&readPreference=secondaryPreferred&retryWrites=false`;

const connectDB = async () => {
  try {
    const connectionOptions = {
      tls: false,  // Ensure TLS is disabled for DocumentDB
      useNewUrlParser: true,
      useUnifiedTopology: true,
    
    };

    console.log('🛠️  Connecting to MongoDB...');
    console.log(`🌐 Connection URI: ${mongoURI}`);

    // Connect to MongoDB
    await mongoose.connect(mongoURI, connectionOptions);

    console.log('✅ MongoDB Connected to AWS DocumentDB');
  } catch (error) {
    console.error(`❌ Database connection error: ${error.message}`);
    process.exit(1);  // Exit the process if unable to connect
  }
};

export default connectDB;