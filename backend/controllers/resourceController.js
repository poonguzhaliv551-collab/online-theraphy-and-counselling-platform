const Resource = require('../models/Resource');

// @desc    Get all resources (filtered)
// @route   GET /api/resources
// @access  Private (All roles)
const getResources = async (req, res) => {
  try {
    const { category, type } = req.query;
    const filter = {};

    if (category) filter.category = category;
    if (type) filter.type = type;

    let resources = await Resource.find(filter).sort({ createdAt: -1 });

    // Seed defaults if empty
    if (resources.length === 0 && !category && !type) {
      const defaultResources = [
        {
          title: 'Understanding Cognitive Behavioral Therapy (CBT)',
          content: 'Cognitive behavioral therapy is a highly effective treatment for anxiety and depression. It works by identifying negative thought patterns and helping clients restructure their mental processes to react to situations in more constructive ways.',
          type: 'article',
          category: 'CBT',
          author: 'Dr. Sarah Jenkins'
        },
        {
          title: '5-Minute Morning Mindfulness Routine',
          content: 'Start your day with this simple routine: 1. Sit upright comfortably. 2. Take five deep, slow breaths. 3. Observe three physical sensations. 4. Set one positive intention for the day. This simple practice regulates your nervous system.',
          type: 'wellnessTip',
          category: 'Mindfulness',
          author: 'Coach Marcus Vance'
        },
        {
          title: 'Managing Panic Attacks: The 5-4-3-2-1 Grounding Method',
          content: 'If you feel panic rising, look around and name: 5 things you can see, 4 things you can physically feel, 3 things you can hear, 2 things you can smell, and 1 thing you can taste. This shifts focus from internal panic to external reality.',
          type: 'guide',
          category: 'Anxiety',
          author: 'Dr. Sarah Jenkins'
        },
        {
          title: 'Depression: Overcoming the Cycle of Inactivity',
          content: 'Depression often makes us withdraw, leading to less physical movement, which in turn deepens the depressive mood. Breaking the cycle requires scheduling tiny, easily achievable tasks (behavioral activation), even if it is just washing a single plate.',
          type: 'article',
          category: 'Depression',
          author: 'Dr. Evelyn Carter'
        }
      ];

      await Resource.insertMany(defaultResources);
      resources = await Resource.find({}).sort({ createdAt: -1 });
    }

    res.status(200).json({
      success: true,
      count: resources.length,
      data: resources
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

// @desc    Create new library resource
// @route   POST /api/resources
// @access  Private (Therapist or Admin only)
const createResource = async (req, res) => {
  try {
    const { title, content, type, category, mediaUrl } = req.body;

    const resource = await Resource.create({
      title,
      content,
      type,
      category,
      author: req.user.name,
      mediaUrl
    });

    res.status(201).json({
      success: true,
      message: 'Resource article created successfully',
      data: resource
    });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getResources,
  createResource
};
