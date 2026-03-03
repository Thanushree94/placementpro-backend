const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true
  },
  password: {
    type: String,
    required: true
  },
  role: {
    type: String,
    enum: ['student', 'tpo', 'alumni'],
    required: true
  },
  cgpa: {
    type: Number,
    default: 0
  },
  branch: {
    type: String,
    default: 'CSE'
  },
  backlogs: {
    type: Number,
    default: 0
  },
  graduationYear: {
    type: Number,
    default: 2025
  },
  phone: {
    type: String,
    default: ''
  },
  skills: {
    type: [String],
    default: []
  },
  profilePhoto: {
    type: String,
    default: ''
  },
  resumeUrl: {
    type: String,
    default: ''
  },
  linkedin: {
    type: String,
    default: ''
  },
  github: {
    type: String,
    default: ''
  },
  isPlaced: {
    type: Boolean,
    default: false
  }
  ,
college: {
  type: String,
  default: ''
}
}, { timestamps: true });

userSchema.pre('save', async function() {
  if (!this.isModified('password')) return;
  this.password = await bcrypt.hash(this.password, 12);
});

userSchema.methods.comparePassword = async function(candidatePassword) {
  return await bcrypt.compare(candidatePassword, this.password);
};

module.exports = mongoose.model('User', userSchema);