import { Schema } from "../util.js";

import Base from "./Base.js";

import type { WrappedReport as WrappedReportData } from "e621-openapi/types";

interface WrappedReport extends WrappedReportData {}
/** @category Models */
@Schema("WrappedReport")
class WrappedReport extends Base<WrappedReportData> {}

export default WrappedReport;
