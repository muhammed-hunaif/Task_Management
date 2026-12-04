const router = require('express').Router();
const {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  updateTaskStatus,
  deleteTask,
} = require('../controllers/taskController');
const {
  idParam,
  createTaskRules,
  updateTaskRules,
  updateStatusRules,
  listTaskRules,
} = require('../validators/taskValidators');
const validate = require('../middleware/validate');
const { protect, authorize } = require('../middleware/auth');
const { ROLES } = require('../config/constants');

router.use(protect);

router
  .route('/')
  .get(listTaskRules, validate, getTasks)
  .post(authorize(ROLES.ADMIN), createTaskRules, validate, createTask);

router
  .route('/:id')
  .get(idParam, validate, getTaskById)
  .put(authorize(ROLES.ADMIN), updateTaskRules, validate, updateTask)
  .delete(authorize(ROLES.ADMIN), idParam, validate, deleteTask);

router.patch('/:id/status', updateStatusRules, validate, updateTaskStatus);

module.exports = router;
