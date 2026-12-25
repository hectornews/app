export class SubmissionError extends Error {
  private static readonly MESSAGE = "Hacker News rejected your submission. Try again later.";

  constructor(message?: string, options?: ErrorOptions) {
    super(message || SubmissionError.MESSAGE, options);
    this.name = "SubmissionError";
  }
}

export class DuplicateSubmissionError extends Error {
  constructor(
    public readonly id: number,
    options?: ErrorOptions,
  ) {
    super("This link has already been submitted.", options);
    this.name = "DuplicateSubmissionError";
  }
}
