import { Schema } from "../util.js";

import Base from "./Base.js";

import type { PostDeletion as PostDeletionData } from "e621-openapi/types";

interface PostDeletion extends PostDeletionData {}
/** @category Models */
@Schema("PostDeletion")
class PostDeletion extends Base<PostDeletionData> {}

export default PostDeletion;
