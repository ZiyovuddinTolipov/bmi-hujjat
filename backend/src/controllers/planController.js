const Plan = require('../models/Plan');
const User = require('../models/User');

const GB = 1024 * 1024 * 1024;
const MB = 1024 * 1024;

const DEFAULT_PLANS = [
  {
    name: 'free',
    displayName: 'Free',
    storageLimit: 5 * GB,
    maxFileSize: 100 * MB,
    price: 0,
    billingPeriod: 'free',
    isDefault: true,
    sortOrder: 0,
    badge: '',
    features: [
      '5 GB xotira',
      'Fayl hajmi 100 MB gacha',
      'E2E shifrlash',
      'Havola orqali ulashish',
    ],
  },
  {
    name: 'pro',
    displayName: 'Pro',
    storageLimit: 50 * GB,
    maxFileSize: 500 * MB,
    price: 5,
    currency: 'USD',
    billingPeriod: 'month',
    sortOrder: 1,
    badge: 'Mashhur',
    features: [
      '50 GB xotira',
      'Fayl hajmi 500 MB gacha',
      'E2E shifrlash',
      'Parollik ulashish',
      'Yuklash statistikasi',
      'Ustuvor qo\'llab-quvvatlash',
    ],
  },
  {
    name: 'business',
    displayName: 'Business',
    storageLimit: 200 * GB,
    maxFileSize: 2 * GB,
    price: 15,
    currency: 'USD',
    billingPeriod: 'month',
    sortOrder: 2,
    badge: '',
    features: [
      '200 GB xotira',
      'Fayl hajmi 2 GB gacha',
      'E2E shifrlash',
      'Parollik ulashish',
      'Yuklash statistikasi',
      'Admin boshqaruvi',
      'Maxsus qo\'llab-quvvatlash',
      'API kirish imkoniyati',
    ],
  },
];

const seedPlans = async () => {
  for (const p of DEFAULT_PLANS) {
    await Plan.findOneAndUpdate({ name: p.name }, p, { upsert: true, new: true });
  }
};

// Public: list active plans
const getPlans = async (req, res) => {
  try {
    const plans = await Plan.find({ isActive: true }).sort({ sortOrder: 1 }).lean();
    res.json({ plans });
  } catch {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Admin: list all plans
const adminGetPlans = async (req, res) => {
  try {
    const plans = await Plan.find().sort({ sortOrder: 1 }).lean();
    res.json({ plans });
  } catch {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Admin: create plan
const adminCreatePlan = async (req, res) => {
  try {
    const plan = await Plan.create(req.body);
    res.status(201).json({ plan });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Admin: update plan
const adminUpdatePlan = async (req, res) => {
  try {
    const plan = await Plan.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!plan) return res.status(404).json({ error: 'Plan topilmadi' });
    res.json({ plan });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
};

// Admin: delete plan
const adminDeletePlan = async (req, res) => {
  try {
    const plan = await Plan.findById(req.params.id);
    if (!plan) return res.status(404).json({ error: 'Plan topilmadi' });
    if (plan.isDefault) return res.status(400).json({ error: 'Standart planni o\'chirib bo\'lmaydi' });
    await Plan.findByIdAndDelete(req.params.id);
    res.json({ message: 'Plan o\'chirildi' });
  } catch {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

// Admin: assign plan to user
const assignPlanToUser = async (req, res) => {
  try {
    const { planId } = req.body;
    const plan = await Plan.findById(planId);
    if (!plan) return res.status(404).json({ error: 'Plan topilmadi' });

    const user = await User.findByIdAndUpdate(
      req.params.userId,
      { planId: plan._id, planName: plan.name, storageLimit: plan.storageLimit },
      { new: true }
    );
    if (!user) return res.status(404).json({ error: 'Foydalanuvchi topilmadi' });

    res.json({ user });
  } catch {
    res.status(500).json({ error: 'Server xatosi' });
  }
};

module.exports = { getPlans, adminGetPlans, adminCreatePlan, adminUpdatePlan, adminDeletePlan, assignPlanToUser, seedPlans };
