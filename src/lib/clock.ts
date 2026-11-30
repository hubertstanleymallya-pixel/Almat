// Wall-clock access kept out of render bodies (React purity rules).
export const now = () => Date.now();
