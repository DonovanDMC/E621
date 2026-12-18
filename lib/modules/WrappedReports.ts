import { wrappedReports_show } from "e621-openapi/sdk";

import WrappedReport from "../models/WrappedReport.js";
import { GetResponse, OperationID } from "../util.js";

import Base from "./Base.js";

import type { WrappedReport as WrappedReportData, WrappedReportsShowResponses } from "e621-openapi/types";

/** @category Modules/Types */
export interface WrappedReportPendingResponse extends GetResponse<WrappedReportsShowResponses, 202> {}

/** @category Modules */
export default class WrappedReports extends Base {
    static readonly moduleKey = "wrappedReports" as const;
    /** Returns a pending status instead of the report while it's being built. Use `retry_after` to know when to try again. */
    @OperationID("wrapped_reports#show")
    async get(year: number): Promise<WrappedReport | WrappedReportPendingResponse> {
        return wrappedReports_show({
            client: this.client,
            path: { year },
        }).then((res) => {
            if (res.response?.status === 202) return res.data as WrappedReportPendingResponse;
            return this._handleResponse(res as typeof res & { data?: WrappedReportData }, 200, true, WrappedReport);
        });
    }
}
