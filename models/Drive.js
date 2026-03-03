const mongoose = require('mongoose');

const driveSchema = new mongoose.Schema({
  companyName: {
    type: String,
    required: true,
    trim: true
  },
  role: {
    type: String,
    required: true
  },
  ctc: {
    type: String,
    required: true
  },
  location: {
    type: String,
    default: ''
  },
  minCGPA: {
    type: Number,
    default: 0
  },
  maxBacklogs: {
    type: Number,
    default: 0
  },
  branches: {
    type: [String],
    default: []
  },
  driveDate: {
    type: String,
    default: ''
  },
  lastApplyDate: {
    type: String,
    required: true
  },
  description: {
    type: String,
    default: ''
  },
  college: {
    type: String,
    required: true
  },
  postedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  applicants: [{
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    appliedAt: {
      type: Date,
      default: Date.now
    },
    status: {
      type: String,
      enum: ['applied', 'shortlisted', 'selected', 'rejected'],
      default: 'applied'
    }
  }],
  status: {
    type: String,
    enum: ['active', 'closed'],
    default: 'active'
  }
}, { timestamps: true });

module.exports = mongoose.model('Drive', driveSchema);