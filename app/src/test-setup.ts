// The screens' tests close and reopen the app themselves. The files that end in .test.ts don't need this: they run in plain Node.
process.env.RNTL_SKIP_AUTO_CLEANUP = 'true';
// A failing test prints what went wrong, not every shape on the page.
process.env.DEBUG_PRINT_LIMIT = '0';
