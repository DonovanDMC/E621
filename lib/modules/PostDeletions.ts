import { postDeletions_index, postDeletions_show } from "e621-openapi/sdk";
import { type PostDeletionsIndexData } from "e621-openapi/types";

import PostDeletion from "../models/PostDeletion.js";
import { OperationID, prefixKeys, type TransformDataQueryToOptions } from "../util.js";

import Base from "./Base.js";

/** @category Modules/Types */
export interface SearchPostDeletionsOptions extends TransformDataQueryToOptions<PostDeletionsIndexData> {}

/** @category Modules */
export default class PostDeletions extends Base {
    static readonly moduleKey = "postDeletions" as const;
    @OperationID("post_deletions#show")
    async get(id: number): Promise<PostDeletion | null> {
        return postDeletions_show({
            client: this.client,
            path: { id },
        }).then(res => this._handleResponse(res, 200, false, PostDeletion));
    }

    @OperationID("post_deletions#index")
    async search(options?: SearchPostDeletionsOptions): Promise<Array<PostDeletion>> {
        return postDeletions_index({
            client: this.client,
            query: prefixKeys(options, "search", ["limit", "page"]),
        }).then(res => this._handleResponse(res, 200, true, PostDeletion));
    }
}
