import {
    tagAliases_approve,
    tagAliasRequests_check,
    tagAliasRequests_create,
    tagAliases_update,
    tagAliases_show,
    tagAliases_destroy,
    tagAliases_index,
    tagAliases_undo,
} from "e621-openapi/sdk";
import { type TagAliasRequestsCheckResponses, type TagAliasesUpdateData, type TagAliasRequestsCreateData, type TagAliasesIndexData } from "e621-openapi/types";

import TagAlias from "../models/TagAlias.js";
import { GetResponse, OperationID, prefixKeys, type TransformDataBodyToOptions, type TransformDataQueryToOptions } from "../util.js";

import Base from "./Base.js";

/** @category Modules/Types */
export interface CreateTagAliasOptions extends TransformDataBodyToOptions<TagAliasRequestsCreateData> {}
/** @category Modules/Types */
export interface UpdateTagAliasOptions extends TransformDataBodyToOptions<TagAliasesUpdateData> {}
/** @category Modules/Types */
export interface SearchTagAliasesOptions extends TransformDataQueryToOptions<TagAliasesIndexData> {}
/** @category Modules/Types */
export interface TagAliasRequestCheckResponse extends GetResponse<TagAliasRequestsCheckResponses, 200> {}

/** @category Modules */
export default class TagAliases extends Base {
    static readonly moduleKey = "tagAliases" as const;
    @OperationID("tag_aliases#approve")
    async approve(id: number): Promise<null> {
        return tagAliases_approve({
            client: this.client,
            path: { id },
        }).then(res => this._handleResponse(res, 204, true));
    }

    /** Checks a request before it's made, without creating anything. */
    @OperationID("tag_alias_requests#check")
    async check(antecedentName: string, consequentName: string): Promise<TagAliasRequestCheckResponse> {
        return tagAliasRequests_check({
            client: this.client,
            query: { antecedent_name: antecedentName, consequent_name: consequentName },
        }).then(res => this._handleResponse(res, 200, true));
    }

    @OperationID("tag_alias_requests#create")
    async create(options: CreateTagAliasOptions): Promise<string> {
        return tagAliasRequests_create({
            client: this.client,
            body: prefixKeys(options, "tag_alias_request"),
            redirect: "manual",
        }).then(res => this._handleResponse(res, 302, true));
    }

    @OperationID("tag_aliases#show")
    async get(id: number): Promise<TagAlias | null> {
        return tagAliases_show({
            client: this.client,
            path: { id },
        }).then(res => this._handleResponse(res, 200, false, TagAlias));
    }

    @OperationID("tag_aliases#destroy")
    async reject(id: number): Promise<null> {
        return tagAliases_destroy({
            client: this.client,
            path: { id },
        }).then(res => this._handleResponse(res, 204, true));
    }

    @OperationID("tag_aliases#index")
    async search(options?: SearchTagAliasesOptions): Promise<Array<TagAlias>> {
        return tagAliases_index({
            client: this.client,
            query: prefixKeys(options, "search", ["limit", "page"]),
        }).then(res => this._handleResponse(res, 200, true, TagAlias));
    }

    @OperationID("tag_aliases#undo")
    async undo(id: number): Promise<null> {
        return tagAliases_undo({
            client: this.client,
            path: { id },
        }).then(res => this._handleResponse(res, 204, true));
    }

    @OperationID("tag_aliases#update")
    async update(id: number, options: UpdateTagAliasOptions): Promise<null> {
        return tagAliases_update({
            client: this.client,
            path: { id },
            body: prefixKeys(options, "tag_alias"),
        }).then(res => this._handleResponse(res, 204, true));
    }
}
