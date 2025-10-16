"use strict";
/**
 * Shared TypeScript types for KAILASA Live
 * Used by both backend and frontend
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.AuditAction = exports.EntityType = exports.RouteType = exports.StreamStatus = exports.StreamType = exports.ConnectionStatus = exports.UserRole = void 0;
// ============================================================================
// Enums
// ============================================================================
var UserRole;
(function (UserRole) {
    UserRole["ADMIN"] = "ADMIN";
    UserRole["OPERATOR"] = "OPERATOR";
})(UserRole || (exports.UserRole = UserRole = {}));
var ConnectionStatus;
(function (ConnectionStatus) {
    ConnectionStatus["PENDING"] = "PENDING";
    ConnectionStatus["CONNECTED"] = "CONNECTED";
    ConnectionStatus["DISCONNECTED"] = "DISCONNECTED";
    ConnectionStatus["ERROR"] = "ERROR";
})(ConnectionStatus || (exports.ConnectionStatus = ConnectionStatus = {}));
var StreamType;
(function (StreamType) {
    StreamType["INGEST"] = "INGEST";
    StreamType["PUBLISH"] = "PUBLISH";
})(StreamType || (exports.StreamType = StreamType = {}));
var StreamStatus;
(function (StreamStatus) {
    StreamStatus["ACTIVE"] = "ACTIVE";
    StreamStatus["INACTIVE"] = "INACTIVE";
})(StreamStatus || (exports.StreamStatus = StreamStatus = {}));
var RouteType;
(function (RouteType) {
    RouteType["ABR"] = "ABR";
    RouteType["TRANSMUX"] = "TRANSMUX";
})(RouteType || (exports.RouteType = RouteType = {}));
var EntityType;
(function (EntityType) {
    EntityType["SERVER"] = "SERVER";
    EntityType["APPLICATION"] = "APPLICATION";
    EntityType["STREAM"] = "STREAM";
    EntityType["ROUTE"] = "ROUTE";
    EntityType["INGEST_CONFIG"] = "INGEST_CONFIG";
    EntityType["CREDENTIALS"] = "CREDENTIALS";
    EntityType["USER"] = "USER";
})(EntityType || (exports.EntityType = EntityType = {}));
var AuditAction;
(function (AuditAction) {
    AuditAction["CREATE"] = "CREATE";
    AuditAction["UPDATE"] = "UPDATE";
    AuditAction["DELETE"] = "DELETE";
    AuditAction["LOGIN"] = "LOGIN";
    AuditAction["LOGOUT"] = "LOGOUT";
})(AuditAction || (exports.AuditAction = AuditAction = {}));
//# sourceMappingURL=index.js.map