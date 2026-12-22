type LogLevel = "info" | "warn" | "error";
type LogContext = { requestId?: string };

function log(level: LogLevel, event: string, context?: LogContext) {
  console[level](
    JSON.stringify({ level, event, requestId: context?.requestId }),
  );
}

export const logger = {
  info(event: string, context?: LogContext) {
    log("info", event, context);
  },
  warn(event: string, context?: LogContext) {
    log("warn", event, context);
  },
  error(event: string, context?: LogContext) {
    log("error", event, context);
  },
};
