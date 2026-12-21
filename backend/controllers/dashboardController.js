import { getDashboardSummary } from "../models/dashboardModel.js";

export function dashboardController(db) {
  return async (_req, res) => {
    res.json(await getDashboardSummary(db));
  };
}
