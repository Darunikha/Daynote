const Layout = require('../models/Layout');
const { cleanScrapbook, scrapbookProblem, scrapbookFiles } = require('../utils/scrapbook');
const { deleteUnusedFiles } = require('../utils/unusedFiles');
const { ok, fail, asyncHandler } = require('../utils/response');

const MAX_LAYOUTS = 50;

const shape = (l) => ({ _id: l._id, name: l.name, page: l.page });

// GET /api/layouts -> the user's own layouts, newest first
const listLayouts = asyncHandler(async (req, res) => {
  const layouts = await Layout.find({ userId: req.user._id }).sort({ createdAt: -1, _id: -1 }).lean();
  return ok(res, { data: { layouts: layouts.map(shape) } });
});

// POST /api/layouts { name, page }
const createLayout = asyncHandler(async (req, res) => {
  const wrapped = { pages: [req.body.page] };
  const problem = scrapbookProblem(wrapped);
  if (problem) return fail(res, problem, 400);
  const page = cleanScrapbook(wrapped)?.pages[0];
  if (!page) return fail(res, 'That page could not be read', 400);

  if ((await Layout.countDocuments({ userId: req.user._id })) >= MAX_LAYOUTS) {
    return fail(res, `You can keep up to ${MAX_LAYOUTS} layouts of your own. Remove one to add another.`, 400);
  }

  const name = String(req.body.name || '').trim().slice(0, 60) || 'My layout';
  const layout = await Layout.create({ userId: req.user._id, name, page });
  return ok(res, { message: 'Layout saved', data: { layout: shape(layout) }, status: 201 });
});

// DELETE /api/layouts/:id -> pages already made from it are separate copies and stay as they are
const deleteLayout = asyncHandler(async (req, res) => {
  const layout = await Layout.findOneAndDelete({ _id: req.params.id, userId: req.user._id });
  if (!layout) return fail(res, 'We could not find that layout', 404);

  await deleteUnusedFiles(req.user._id, scrapbookFiles({ scrapbook: { pages: [layout.page] } }));
  return ok(res, { message: 'Layout removed', data: { id: layout._id } });
});

module.exports = { listLayouts, createLayout, deleteLayout };
