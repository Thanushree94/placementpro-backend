const express = require('express');
const router = express.Router();
const Drive = require('../models/Drive');
const User = require('../models/User');
const { verifyToken } = require('../middleware/verifyToken');

// TPO - Post a new drive
router.post('/create', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'tpo') {
      return res.status(403).json({ message: 'Only TPO can post drives' });
    }
    const tpo = await User.findById(req.user.id);
    const drive = await Drive.create({
      ...req.body,
      college: tpo.college || 'Default College',
      postedBy: req.user.id
    });

    // Notify all students of same college via socket
    const io = req.app.get('io');
    if (io) {
      io.emit('new-drive', {
        message: `New drive posted: ${drive.companyName} - ${drive.role}`,
        drive
      });
    }

    res.status(201).json({ message: 'Drive posted successfully', drive });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get all drives for student's college
router.get('/my-college', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const drives = await Drive.find({
      college: user.college,
      status: 'active'
    }).sort({ createdAt: -1 });
    res.json(drives);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get eligible drives for student
router.get('/eligible', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const query = {
      status: 'active',
      minCGPA: { $lte: user.cgpa || 0 },
      maxBacklogs: { $gte: user.backlogs || 0 },
    }
    // Only filter by college if both have college set
    if (user.college) {
      query.college = user.college
    }
    const drives = await Drive.find(query).sort({ createdAt: -1 });
    res.json(drives);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Student apply to drive
router.post('/apply/:driveId', verifyToken, async (req, res) => {
  try {
    const drive = await Drive.findById(req.params.driveId);
    if (!drive) return res.status(404).json({ message: 'Drive not found' });

    const alreadyApplied = drive.applicants.find(
      a => a.student.toString() === req.user.id
    );
    if (alreadyApplied) {
      return res.status(400).json({ message: 'Already applied to this drive' });
    }

    drive.applicants.push({ student: req.user.id });
    await drive.save();

    res.json({ message: 'Applied successfully!' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// TPO - Get all drives they posted
router.get('/tpo-drives', verifyToken, async (req, res) => {
  try {
    const drives = await Drive.find({ postedBy: req.user.id })
      .populate('applicants.student', 'name email branch cgpa')
      .sort({ createdAt: -1 });
    res.json(drives);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// TPO - Shortlist a student
router.put('/shortlist/:driveId/:studentId', verifyToken, async (req, res) => {
  try {
    const drive = await Drive.findById(req.params.driveId);
    const applicant = drive.applicants.find(
      a => a.student.toString() === req.params.studentId
    );
    if (!applicant) return res.status(404).json({ message: 'Applicant not found' });

    applicant.status = 'shortlisted';
    await drive.save();

    // Notify student via socket
    const io = req.app.get('io');
    if (io) {
      io.to(req.params.studentId).emit('shortlisted', {
        message: `Congratulations! You are shortlisted for ${drive.companyName}!`,
        drive
      });
    }

    res.json({ message: 'Student shortlisted successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// Get company history for college
router.get('/company-history', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const drives = await Drive.find({ college: user.college })
      .sort({ createdAt: -1 });

    const companyStats = {};
    drives.forEach(drive => {
      if (!companyStats[drive.companyName]) {
        companyStats[drive.companyName] = {
          company: drive.companyName,
          visits: 0,
          totalHired: 0,
          roles: [],
          lastVisit: ''
        };
      }
      companyStats[drive.companyName].visits++;
      companyStats[drive.companyName].totalHired += drive.applicants.filter(
        a => a.status === 'selected'
      ).length;
      companyStats[drive.companyName].roles.push(drive.role);
      companyStats[drive.companyName].lastVisit = drive.createdAt;
    });

    res.json(Object.values(companyStats));
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;