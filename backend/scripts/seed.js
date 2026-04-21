require('dotenv').config();
const mongoose = require('mongoose');
const User = require('../src/models/User');
const Group = require('../src/models/Group');
const connectDB = require('../src/config/db');

/**
 * Seed script to initialize admin user and groups on first deploy
 * Run with: npm run seed
 */
async function seed() {
  try {
    console.log('Connecting to MongoDB...');
    await connectDB(process.env.MONGODB_URI);

    // Support both ADMIN_USERNAME and ADMIN_EMAIL for flexibility.
    // The login route uses the email field, so if ADMIN_USERNAME is set we
    // mirror it into the email field for simple login with "admin".
    const adminUsername = process.env.ADMIN_USERNAME || 'admin';
    const adminEmail = process.env.ADMIN_EMAIL || adminUsername;
    const adminPassword = process.env.ADMIN_PASSWORD || 'changeme123';

    console.log('Creating or updating Admin user...');

    let admin = await User.findOne({ role: 'admin' });
    if (admin) {
      admin.name = 'Admin';
      admin.email = adminEmail;
      admin.password = adminPassword;
      admin.group_id = null;
      admin.avatar_color = '#3B82F6';
      admin.is_active = true;
      await admin.save();
      console.log(`✓ Updated existing admin user: ${admin._id}`);
    } else {
      admin = await User.create({
        name: 'Admin',
        email: adminEmail,
        password: adminPassword,
        role: 'admin',
        group_id: null,
        avatar_color: '#3B82F6',
        is_active: true
      });
      console.log(`✓ Created admin user: ${admin._id}`);
    }

    console.log('Creating Groups...');

    // Create Friends group with admin as creator
    let friendsGroup = await Group.findOne({ name: 'Friends' });
    if (!friendsGroup) {
      friendsGroup = await Group.create({
        name: 'Friends',
        description: 'Friend circle',
        telegram_channel_id: process.env.FRIENDS_CHANNEL_ID,
        telegram_bot_token: process.env.BOT_TOKEN,
        created_by: admin._id
      });
      console.log(`✓ Created Friends group: ${friendsGroup._id}`);
    } else {
      if (!friendsGroup.created_by) {
        friendsGroup.created_by = admin._id;
        await friendsGroup.save();
      }
      console.log(`✓ Friends group already exists: ${friendsGroup._id}`);
    }

    // Create Family group with admin as creator
    let familyGroup = await Group.findOne({ name: 'Family' });
    if (!familyGroup) {
      familyGroup = await Group.create({
        name: 'Family',
        description: 'Family members',
        telegram_channel_id: process.env.FAMILY_CHANNEL_ID,
        telegram_bot_token: process.env.BOT_TOKEN,
        created_by: admin._id
      });
      console.log(`✓ Created Family group: ${familyGroup._id}`);
    } else {
      if (!familyGroup.created_by) {
        familyGroup.created_by = admin._id;
        await familyGroup.save();
      }
      console.log(`✓ Family group already exists: ${familyGroup._id}`);
    }
    console.log('\n========== SEED COMPLETE ==========');
    console.log(`✓ Admin Login Email: ${adminEmail}`);
    console.log(`✓ Admin Password: ${adminPassword}`);
    console.log(`✓ Friends Group: ${friendsGroup._id}`);
    console.log(`✓ Family Group: ${familyGroup._id}`);
    console.log('===================================\n');

    process.exit(0);
  } catch (error) {
    console.error('Seed error:', error);
    process.exit(1);
  }
}

seed();
