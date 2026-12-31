# Test behavior, not implementation

Test what users of the code can observe: return values, errors, state they can read back, and effects on outside systems. Private helpers, internal call order and intermediate data are implementation.

Judge each test by two imagined edits:

- **Break the behavior.** The test must fail. If it doesn't, the assertion is loose, or its expected value came from the code under test or from data the test built.
- **Change only the internals.** The test must still pass.

Rewrite or delete a test that gets either one wrong. Drive the code through its public interface with a concrete input, and take the expected value from the requirement. Pair "this never happens" with a case where it does. Assert the error type callers branch on, not its message.
