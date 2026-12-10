// \0rolldown/runtime.js
var __defProp = Object.defineProperty;
var __esmMin = (fn, res, err) => () => {
	if (err) throw err[0];
	try {
		return fn && (res = fn(fn = 0)), res;
	} catch (e) {
		throw err = [e], e;
	}
};
var __exportAll = (all, flags) => {
	let target = Object.setPrototypeOf({}, null);
	for (var name in all) __defProp(target, name, {
		get: all[name],
		enumerable: true
	});
	if (!(flags & 1)) __defProp(target, Symbol.toStringTag, { value: "Module" });
	return flags & 2 ? target : Object.preventExtensions(target);
};
// .vercel/output/chunks/chunk-DzLdHcTH.js
var chunk_DzLdHcTH_exports = /* @__PURE__ */ __exportAll({ status: () => status });
var status;
var init_chunk_DzLdHcTH = __esmMin((() => {
	status = "BUILDING";
}));
// .vercel/output/functions/__internal_fetch_1rxhr8.func/index.js
function isCallable$1(thing) {
	return thing instanceof Function || typeof thing === "function";
}
function unique(arr) {
	return Array.from(new Set(arr));
}
// @__NO_SIDE_EFFECTS__
function getGlobalObject(moduleId, defaultValue) {
	const globals = getGlobals();
	return globals[moduleId] ?? (globals[moduleId] = defaultValue);
}
function getGlobals() {
	var _a;
	globalThis._vike ?? (globalThis._vike = {});
	(_a = globalThis._vike).globals ?? (_a.globals = {});
	return globalThis._vike.globals;
}
if (isBrowser$1()) throw new Error("This file should never be included in the browser.");
const p = typeof process === "undefined" ? {} : process;
const argv = p.argv || [];
const env = p.env || {};
const isColorSupported = !(!!env.NO_COLOR || argv.includes("--no-color")) && (!!env.FORCE_COLOR || argv.includes("--color") || p.platform === "win32" || (p.stdout || {}).isTTY && env.TERM !== "dumb" || !!env.CI);
let formatter = (open, close, replace = open) => (input) => {
	let string = "" + input;
	let index = string.indexOf(close, open.length);
	return ~index ? open + replaceClose(string, close, replace, index) + close : open + string + close;
};
let replaceClose = (string, close, replace, index) => {
	let start = string.substring(0, index) + replace;
	let end = string.substring(index + close.length);
	let nextIndex = end.indexOf(close);
	return ~nextIndex ? start + replaceClose(end, close, replace, nextIndex) : start + end;
};
let createColors = (enabled = isColorSupported) => {
	const cyan = formatter("\x1B[36m", "\x1B[39m");
	return {
		isColorSupported: enabled,
		code: enabled ? cyan : (s) => `\`${s}\``,
		string: enabled ? cyan : (s) => `'${s}'`,
		reset: enabled ? (s) => `\x1B[0m${s}\x1B[0m` : String,
		bold: enabled ? formatter("\x1B[1m", "\x1B[22m", "\x1B[22m\x1B[1m") : String,
		dim: enabled ? formatter("\x1B[2m", "\x1B[22m", "\x1B[22m\x1B[2m") : String,
		italic: enabled ? formatter("\x1B[3m", "\x1B[23m") : String,
		underline: enabled ? formatter("\x1B[4m", "\x1B[24m") : String,
		inverse: enabled ? formatter("\x1B[7m", "\x1B[27m") : String,
		hidden: enabled ? formatter("\x1B[8m", "\x1B[28m") : String,
		strikethrough: enabled ? formatter("\x1B[9m", "\x1B[29m") : String,
		black: enabled ? formatter("\x1B[30m", "\x1B[39m") : String,
		red: enabled ? formatter("\x1B[31m", "\x1B[39m") : String,
		green: enabled ? formatter("\x1B[32m", "\x1B[39m") : String,
		yellow: enabled ? formatter("\x1B[33m", "\x1B[39m") : String,
		blue: enabled ? formatter("\x1B[34m", "\x1B[39m") : String,
		magenta: enabled ? formatter("\x1B[35m", "\x1B[39m") : String,
		cyan: enabled ? cyan : String,
		white: enabled ? formatter("\x1B[37m", "\x1B[39m") : String,
		gray: enabled ? formatter("\x1B[90m", "\x1B[39m") : String,
		bgBlack: enabled ? formatter("\x1B[40m", "\x1B[49m") : String,
		bgRed: enabled ? formatter("\x1B[41m", "\x1B[49m") : String,
		bgGreen: enabled ? formatter("\x1B[42m", "\x1B[49m") : String,
		bgYellow: enabled ? formatter("\x1B[43m", "\x1B[49m") : String,
		bgBlue: enabled ? formatter("\x1B[44m", "\x1B[49m") : String,
		bgMagenta: enabled ? formatter("\x1B[45m", "\x1B[49m") : String,
		bgCyan: enabled ? formatter("\x1B[46m", "\x1B[49m") : String,
		bgWhite: enabled ? formatter("\x1B[47m", "\x1B[49m") : String,
		rm: stripAnsi$1
	};
};
const pc = createColors();
function isBrowser$1() {
	return Object.getOwnPropertyDescriptor(globalThis, "window")?.get?.toString().includes("[native code]") ?? false;
}
function stripAnsi$1(string) {
	return string.replace(ansiRegex$1, "");
}
const ansiRegex$1 = getAnsiRegex$1();
function getAnsiRegex$1() {
	const pattern = ["[\\u001B\\u009B][[\\]()#;?]*(?:(?:(?:(?:;[-a-zA-Z\\d\\/#&.:=?%@~_]+)*|[a-zA-Z\\d]+(?:;[-a-zA-Z\\d\\/#&.:=?%@~_]*)*)?\\u0007)", "(?:(?:\\d{1,4}(?:;\\d{0,4})*)?[\\dA-PR-TZcf-nq-uy=><~]))"].join("|");
	return new RegExp(pattern, "g");
}
const PROJECT_VERSION$1 = "0.4.271";
let globalObject$d;
globalObject$d ?? (globalObject$d = genGlobalConfig());
function genGlobalConfig() {
	return /* @__PURE__ */ getGlobalObject("utils/assertSingleInstance.ts", {
		instances: [],
		alreadyLogged: /* @__PURE__ */ new Set()
	});
}
function getGlobalObjectSafe() {
	globalObject$d ?? (globalObject$d = genGlobalConfig());
	return globalObject$d;
}
const clientNotSingleInstance = "Client runtime loaded twice https://vike.dev/client-runtime-duplicated";
function assertSingleInstance() {
	const globalObject2 = getGlobalObjectSafe();
	{
		const versions = unique(globalObject2.instances);
		assertWarning$1(versions.length <= 1, `vike@${pc.bold(versions[0])} and vike@${pc.bold(versions[1])} loaded which is highly discouraged ${pc.underline("https://vike.dev/warning/version-mismatch")}`, {
			onlyOnce: true,
			showStackTrace: false
		});
	}
	if (globalObject2.checkSingleInstance && globalObject2.instances.length > 1) assertWarning$1(false, clientNotSingleInstance, {
		onlyOnce: true,
		showStackTrace: true
	});
}
function assertSingleInstance_onAssertModuleLoad() {
	getGlobalObjectSafe().instances.push(PROJECT_VERSION$1);
	assertSingleInstance();
}
function assertWarning$1(condition, errorMessage, { onlyOnce, showStackTrace }) {
	const globalObject2 = getGlobalObjectSafe();
	if (condition) return;
	const msg = `[Vike][Warning] ${errorMessage}`;
	{
		const { alreadyLogged } = globalObject2;
		const key = msg;
		if (alreadyLogged.has(key)) return;
		else alreadyLogged.add(key);
	}
	if (showStackTrace) console.warn(new Error(msg));
	else console.warn(msg);
}
function isNodeJS() {
	if (typeof process === "undefined") return false;
	if (!process.cwd) return false;
	if (!process.versions || typeof process.versions.node === "undefined") return false;
	if (!process.release || process.release.name !== "node") return false;
	return true;
}
function createErrorWithCleanStackTrace$1(errorMessage, numberOfStackTraceLinesToRemove2) {
	const err = new Error(errorMessage);
	if (isNodeJS()) err.stack = clean$1(err.stack, numberOfStackTraceLinesToRemove2);
	return err;
}
function clean$1(errStack, numberOfStackTraceLinesToRemove2) {
	if (!errStack) return errStack;
	const stackLines = splitByLine$1(errStack);
	let linesRemoved = 0;
	return stackLines.filter((line) => {
		if (line.includes(" (internal/") || line.includes(" (node:internal")) return false;
		if (linesRemoved < numberOfStackTraceLinesToRemove2 && isStackTraceLine$1(line)) {
			linesRemoved++;
			return false;
		}
		return true;
	}).join("\n");
}
function isStackTraceLine$1(line) {
	return line.startsWith("    at ");
}
function splitByLine$1(str) {
	return str.split(/\r?\n/);
}
function colorVike(str) {
	return pc.bold(pc.yellow(str));
}
function colorError(str) {
	return pc.bold(pc.red(str));
}
function colorWarning(str) {
	return pc.yellow(str);
}
const globalObject$c = /* @__PURE__ */ getGlobalObject("utils/assert.ts", { alreadyLogged: /* @__PURE__ */ new Set() });
assertSingleInstance_onAssertModuleLoad();
const tagVike = `[vike]`;
const tagVikeWithVersion = `[vike@${PROJECT_VERSION$1}]`;
const tagTypeBug = "Bug";
function assert$1(condition, debugInfo) {
	if (condition) return;
	let errMsg = [`You stumbled upon a Vike bug. Go to ${pc.underline("https://github.com/vikejs/vike/issues/new?template=bug.yml")} and copy-paste this error. A maintainer will fix the bug (usually within 24 hours).`, getDebugInfoStr(debugInfo)].filter(Boolean).join(" ");
	errMsg = addTags(errMsg, tagTypeBug, true);
	const internalError = createError(errMsg);
	globalObject$c.onBeforeLog?.();
	globalObject$c.onBeforeErr?.(internalError);
	throw internalError;
}
function getDebugInfoStr(debugInfo) {
	if (!debugInfo) return null;
	const debugInfoSerialized = typeof debugInfo === "string" ? debugInfo : JSON.stringify(debugInfo);
	return pc.dim(`Debug for maintainers (you can ignore this): ${debugInfoSerialized}`);
}
function assertUsage$1(condition, errMsg, { showStackTrace, exitOnError } = {}) {
	if (condition) return;
	showStackTrace = showStackTrace || globalObject$c.alwaysShowStackTrace;
	errMsg = addTags(errMsg, "Wrong Usage");
	const usageError = createError(errMsg);
	globalObject$c.onBeforeLog?.();
	globalObject$c.onBeforeErr?.(usageError);
	if (!exitOnError) throw usageError;
	else {
		console.error(showStackTrace ? usageError : errMsg);
		process.exit(1);
	}
}
function getProjectError(errMsg) {
	errMsg = addTags(errMsg, "Error");
	return createError(errMsg);
}
function assertWarning(condition, msg, { onlyOnce, showStackTrace }) {
	if (condition) return;
	showStackTrace = showStackTrace || globalObject$c.alwaysShowStackTrace;
	if (onlyOnce) {
		const { alreadyLogged } = globalObject$c;
		const key = onlyOnce === true ? msg : onlyOnce;
		if (alreadyLogged.has(key)) return;
		alreadyLogged.add(key);
	}
	const msgWithTags = addTags(msg, "Warning");
	globalObject$c.onBeforeLog?.();
	if (showStackTrace) {
		const err = createError(msgWithTags);
		globalObject$c.onBeforeErr?.(err);
		console.warn(err);
	} else console.warn(msgWithTags);
}
function assertInfo(condition, msg, { onlyOnce }) {
	msg = addTags(msg, null);
	globalObject$c.onBeforeLog?.();
	console.log(msg);
}
function addTags(msg, tagType, showProjectVersion = false) {
	const tagVike2 = getTagVike(showProjectVersion);
	const tagTypeOuter = getTagType(tagType);
	const whitespace = getTagWhitespace(msg);
	if (globalObject$c.addAssertTagsDev) return `${globalObject$c.addAssertTagsDev(tagVike2, tagTypeOuter)}${whitespace}${msg}`;
	else return `${`${tagVike2}${tagTypeOuter}`}${whitespace}${msg}`;
}
function getTagWhitespace(msg) {
	if (msg.startsWith("[")) return "";
	else return " ";
}
function getTagType(tagType) {
	if (!tagType) return "";
	let tag = `[${tagType}]`;
	if (tagType === "Warning") tag = colorWarning(tag);
	else tag = colorError(tag);
	return tag;
}
function getTagVike(showProjectVersion = false) {
	return colorVike(showProjectVersion ? tagVikeWithVersion : tagVike);
}
function isVikeBug(err) {
	return String(err).includes(`[${tagTypeBug}]`);
}
function setAssertAlwaysShowStackTrace() {
	globalObject$c.alwaysShowStackTrace = true;
}
function createError(errMsg) {
	const err = createErrorWithCleanStackTrace$1(errMsg, 3);
	if (globalObject$c.addAssertTagsDev) err.stack = err.stack?.replace(/^Error:\s*/, "");
	return err;
}
function objectAssign(obj, objAddendum, objAddendumCanBeOriginalObject) {
	if (!objAddendum) return;
	if (!objAddendumCanBeOriginalObject) assert$1(!objAddendum._isOriginalObject);
	Object.defineProperties(obj, Object.getOwnPropertyDescriptors(objAddendum));
}
function getTerminalWidth() {
	return typeof process !== "undefined" && typeof process.stdout !== "undefined" && process.stdout.columns || void 0;
}
function isArray(value) {
	return Array.isArray(value);
}
function isObject$1(value) {
	return typeof value === "object" && value !== null;
}
const flags = [
	"vike",
	"vike:config",
	"vike:crawl",
	"vike:file-change",
	"vike:error",
	"vike:transpile-resolve",
	"vike:pluginExtractAssets",
	"vike:pluginExtractExportNames",
	"vike:glob",
	"vike:globalContext",
	"vike:log",
	"vike:optimizeDeps",
	"vike:outDir",
	"vike:pageFiles",
	"vike:pointer-imports",
	"vike:requireResolve",
	"vike:routing",
	"vike:setup",
	"vike:staticReplace",
	"vike:stream",
	"vike:virtualFiles",
	"vike:vite-config-user",
	"vike:vite-rpc"
];
const flagsSkipWildcard = ["vike:log"];
const isUsed = true;
const DEBUG$1 = getDEBUG$1() || "";
assertFlagsActivated();
function createDebug(flag, optionsGlobal) {
	assert$1(flags.includes(flag));
	assert$1(isUsed);
	const debugWithOptions = (optionsLocal) => {
		return (...msgs) => {
			debug_(flag, {
				...optionsGlobal,
				...optionsLocal
			}, ...msgs);
		};
	};
	const debug2 = (...msgs) => debugWithOptions({})(...msgs);
	objectAssign(debug2, {
		options: debugWithOptions,
		isActivated: isDebug$1(flag)
	});
	return debug2;
}
function debug$4(flag, ...msgs) {
	return debug_(flag, {}, ...msgs);
}
function debug_(flag, options, ...msgs) {
	assert$1(isUsed);
	if (!isDebug$1(flag)) return;
	let [msgFirst, ...msgsRest] = msgs;
	const padding = " ".repeat(flag.length + 1);
	msgFirst = formatMsg(msgFirst, options, padding, "FIRST");
	msgsRest = msgsRest.map((msg, i) => {
		const position = i === msgsRest.length - 1 ? "LAST" : "MIDDLE";
		return formatMsg(msg, options, padding, position);
	});
	let logFirst;
	let logsRest;
	if (msgsRest.length <= 1 && [msgFirst, ...msgsRest].every((m) => typeof m === "string" ? !m.includes("\n") : !isObject$1(m))) {
		logFirst = [msgFirst, ...msgsRest].map((m) => typeof m !== "string" ? m : m.trim());
		logsRest = [];
	} else {
		logFirst = [msgFirst];
		logsRest = msgsRest;
	}
	console.log("\x1B[1m%s\x1B[0m", flag, ...logFirst);
	logsRest.forEach((msg) => {
		console.log(msg);
	});
}
function isDebug$1(flag) {
	assert$1(isUsed);
	assert$1(flag === void 0 || flag && flags.includes(flag));
	const { flagsActivated, isAll, isGlobal } = getFlagsActivated();
	if (flag) return flagsActivated.includes(flag) || isAll && !flagsSkipWildcard.includes(flag);
	else return isAll || flagsActivated.length > 0 || isGlobal;
}
function isDebugError() {
	return isDebug$1("vike:error");
}
function formatMsg(info, options, padding, position) {
	if (info === void 0) return;
	let str = position === "FIRST" ? "" : padding;
	if (typeof info === "string") str += info;
	else if (isArray(info)) {
		if (info.length === 0) str += options.serialization?.emptyArray ?? "[]";
		else str += info.map(strUnknown).join("\n");
	} else str += strUnknown(info);
	str = pad(str, padding);
	if (position !== "LAST" && position !== "FIRST") str += "\n";
	return str;
}
function pad(str, padding) {
	const terminalWidth = getTerminalWidth();
	const lines = [];
	str.split("\n").forEach((line) => {
		if (!terminalWidth) lines.push(line);
		else chunk(line, terminalWidth - padding.length).forEach((chunk2) => {
			lines.push(chunk2);
		});
	});
	return lines.join("\n" + padding);
}
function chunk(str, size) {
	if (str.length <= size) return [str];
	const chunks = str.match(new RegExp(".{1," + size + "}", "g"));
	assert$1(chunks);
	return chunks;
}
function strUnknown(thing) {
	return typeof thing === "string" ? thing : strObj(thing);
}
function strObj(obj, newLines = true) {
	return JSON.stringify(obj, replaceFunctionSerializer, newLines ? 2 : void 0);
}
function replaceFunctionSerializer(_key, value) {
	if (isCallable$1(value)) return value.toString().split(/\s+/).join(" ");
	return value;
}
function assertFlagsActivated() {
	assert$1(isUsed);
	const { flagsActivated } = getFlagsActivated();
	flagsActivated.forEach((flag) => {
		assertUsage$1(flags.includes(flag), `Unknown DEBUG flag ${pc.cyan(flag)}. Valid flags:
${flags.map((f) => `  ${pc.cyan(f)}`).join("\n")}`);
	});
}
function getFlagsActivated() {
	return {
		flagsActivated: DEBUG$1.match(/\bvike:[a-zA-Z-]+/g) ?? [],
		isAll: DEBUG$1.includes("vike:*"),
		isGlobal: /\bvike\b([^:]|$)/.test(DEBUG$1)
	};
}
function getDEBUG$1() {
	assert$1(isUsed);
	try {
		return;
	} catch {}
	try {
		return process.env.DEBUG;
	} catch {}
	return null;
}
function isBrowser() {
	return Object.getOwnPropertyDescriptor(globalThis, "window")?.get?.toString().includes("[native code]") ?? false;
}
function assertIsNotBrowser() {
	assert$1(!isBrowser());
}
assertIsNotBrowser();
if (isDebug$1("vike:log")) trackLogs();
function trackLogs() {
	const logOriginal = process.stdout.write;
	const log = (msg) => logOriginal.call(process.stdout, msg + "\n");
	["stdout", "stderr"].forEach((stdName) => {
		var methodOriginal = process[stdName].write;
		process[stdName].write = function(...args) {
			log(pc.bold(pc.blue("*** LOG ***")));
			methodOriginal.apply(process[stdName], args);
			log((/* @__PURE__ */ new Error()).stack.replace(/^Error(\:|)/, pc.magenta("*** LOG ORIGIN ***")));
		};
	});
	Error.stackTraceLimit = 1e400;
}
function joinEnglish(arr, conjunction, { color = (s) => s, trailingComma = true } = {}) {
	assert$1(arr.length > 0);
	if (arr.length === 1) return color(arr[0]);
	const firsts = arr.slice(0, arr.length - 1);
	const last = arr[arr.length - 1];
	const lastComma = trailingComma && arr.length > 2 ? "," : "";
	return firsts.map(color).join(", ") + `${lastComma} ${conjunction} ` + color(last);
}
assertIsNotBrowser();
function assertVersion(dependencyName, versionActual, versionExpectedList) {
	assertUsage$1(isVersionMatch(versionActual, versionExpectedList), `${pc.bold(dependencyName)} ${pc.red(pc.bold(versionActual))} isn't supported, use ${pc.bold(dependencyName)} ${joinEnglish([...versionExpectedList, "above"].map((v) => pc.green(pc.bold(v))), "or", { trailingComma: false })}.`);
}
function isVersionMatch(versionActual, versionExpectedList) {
	assert$1(versionActual);
	assert$1(versionExpectedList);
	assert$1(versionExpectedList.length > 0);
	const versionActualMajor = parseVersion(versionActual)[0];
	const versionExpectedListSameMajor = versionExpectedList.filter((versionExpected) => {
		return parseVersion(versionExpected)[0] === versionActualMajor;
	});
	assert$1(versionExpectedListSameMajor.length <= 1);
	const versionExpectedSameMajor = versionExpectedListSameMajor[0];
	if (versionExpectedSameMajor) return isSameOrAbove(versionActual, versionExpectedSameMajor);
	else return versionExpectedList.every((versionExpected) => isSameOrAbove(versionActual, versionExpected));
}
function isSameOrAbove(versionActual, versionExpected) {
	const p1 = parseVersion(versionActual);
	const p2 = parseVersion(versionExpected);
	if (p1[0] !== p2[0]) return p1[0] > p2[0];
	if (p1[1] !== p2[1]) return p1[1] > p2[1];
	if (p1[2] !== p2[2]) return p1[2] > p2[2];
	return true;
}
function parseVersion(version) {
	version = version.split("-")[0];
	let partsStr = version.split(".");
	partsStr = partsStr.slice(0, 3);
	assert$1(partsStr.length === 3);
	assert$1(partsStr.every((s) => s.length > 0));
	return partsStr.map((s) => parseInt(s, 10));
}
const nodeVersionMin = "20.19.0";
function assertNodeVersion() {
	if (!isNodeJS()) return;
	assertVersion("Node.js", process.versions.node, [nodeVersionMin, "22.12.0"]);
}
const globalObject$b = /* @__PURE__ */ getGlobalObject("./installUncaughtErrorHandlers.ts", { installed: false });
function installUncaughtErrorHandlers() {
	if (globalObject$b.installed) return;
	globalObject$b.installed = true;
	if (typeof process === "undefined") return;
	process?.addListener?.("uncaughtException", (err) => {
		console.error(err);
		if (isWriteError(err)) process.exit(1);
	});
	process?.addListener?.("unhandledRejection", (err) => {
		console.error(err);
	});
}
function isWriteError(err) {
	const { syscall, code } = err ?? {};
	return syscall === "write" && (code === "EPIPE" || code === "EIO");
}
assertEnvServer();
onLoad();
function assertEnvServer() {
	assertIsNotBrowser();
	assertNodeVersion();
}
function onLoad() {
	installUncaughtErrorHandlers();
	if (isDebugError()) {
		Error.stackTraceLimit = 1e400;
		setAssertAlwaysShowStackTrace();
	}
	addEcosystemStamp();
}
function addEcosystemStamp() {
	const g = globalThis;
	g._isVikeApp = {};
	g._isVitePluginSsr = true;
}
const knownUserAgents = {
	deno: "Deno",
	bun: "Bun",
	workerd: "Cloudflare-Workers",
	node: "Node.js"
};
const _getRuntimeKey = () => {
	const global = globalThis;
	if (typeof navigator !== "undefined" && typeof navigator.userAgent === "string") {
		for (const [runtimeKey2, userAgent] of Object.entries(knownUserAgents)) if (checkUserAgentEquals(userAgent)) return runtimeKey2;
	}
	if (typeof global?.EdgeRuntime === "string") return "edge-light";
	if (global?.fastly !== void 0) return "fastly";
	if (global?.process?.release?.name === "node") return "node";
	return "other";
};
let runtimeKey;
const getRuntimeKey = () => {
	if (runtimeKey === void 0) runtimeKey = _getRuntimeKey();
	return runtimeKey;
};
const checkUserAgentEquals = (platform) => {
	return navigator.userAgent.startsWith(platform);
};
function getAdapterRuntime(adapter, adapterArgs, runtimeArgs, request) {
	const node = request?.runtime?.node;
	return {
		runtime: getRuntimeKey(),
		...runtimeArgs,
		adapter,
		...adapterArgs,
		...node?.req,
		...node?.res
	};
}
const universalSymbol = Symbol.for("universal");
const unboundSymbol = Symbol.for("unbound");
const contextSymbol = Symbol.for("unContext");
const pathSymbol = Symbol.for("unPath");
const methodSymbol = Symbol.for("unMethod");
const orderSymbol = Symbol.for("unOrder");
const nameSymbol = Symbol.for("unName");
const urlSymbol = Symbol.for("unUrl");
const keepBodySymbol = Symbol.for("universal-middleware.keepBody");
const runsSymbol = Symbol.for("unRuns");
const optionsToSymbols = {
	name: nameSymbol,
	method: methodSymbol,
	path: pathSymbol,
	order: orderSymbol,
	context: contextSymbol,
	runs: runsSymbol
};
function cancelReplacedBody(replaced, replacement) {
	const body = replaced.body;
	if (!replacement || replacement === replaced || !body || replacement.body === body) return;
	setTimeout(() => {
		if (!body.locked && !replaced.bodyUsed) body.cancel().catch(() => {});
	});
}
function withMutableHeaders(response) {
	if (response.status < 200) return response;
	const probe = "x-universal-middleware-probe";
	const value = response.headers.get(probe);
	try {
		if (value === null) response.headers.delete(probe);
		else response.headers.set(probe, value);
		return response;
	} catch {
		return Object.defineProperties(new Response(response.body, response), {
			url: { value: response.url },
			redirected: { value: response.redirected },
			type: { value: response.type }
		});
	}
}
function url(request) {
	if (request[urlSymbol]) return request[urlSymbol];
	if (Object.isFrozen(request) || Object.isSealed(request)) return new URL(request.url);
	request[urlSymbol] = new URL(request.url);
	return request[urlSymbol];
}
function cloneRequest(request, fields) {
	if (!fields) return request.clone();
	return new Request(fields?.url ?? request.url, {
		method: fields?.method ?? request.method,
		headers: fields?.headers ?? request.headers,
		body: fields?.body ?? request.body,
		mode: fields?.mode ?? request.mode,
		credentials: fields?.credentials ?? request.credentials,
		cache: fields?.cache ?? request.cache,
		redirect: fields?.redirect ?? request.redirect,
		referrer: fields?.referrer ?? request.referrer,
		integrity: fields?.integrity ?? request.integrity,
		keepalive: fields?.keepalive ?? request.keepalive,
		referrerPolicy: fields?.referrerPolicy ?? request.referrerPolicy,
		signal: fields?.signal ?? request.signal,
		duplex: "half"
	});
}
function keepBody(request) {
	if (request.method === "GET" || request.method === "HEAD") return;
	if (keepBodySymbol in request || !Object.isExtensible(request)) return;
	if (Object.getOwnPropertyDescriptor(request, "arrayBuffer")?.configurable === false) return;
	const proto = Object.getPrototypeOf(request);
	if (request.runtime?.node?.req?.rawBody) return;
	const read = request.arrayBuffer.bind(request);
	const clone = request.clone.bind(request);
	const keptType = request.headers.get("content-type") ?? "";
	const type = () => request.headers.get("content-type") ?? keptType;
	let kept;
	const bytes = () => {
		if (!kept) {
			kept = read();
			kept.catch(() => {
				kept = void 0;
			});
		}
		return kept;
	};
	const copy = async () => (await bytes()).slice(0);
	const replay = () => new ReadableStream({ async pull(controller) {
		controller.enqueue(new Uint8Array(await copy()));
		controller.close();
	} }, { highWaterMark: 0 });
	const asResponse = async () => new Response(await bytes(), { headers: { "content-type": type() } });
	const replays = () => kept && Reflect.get(proto, "body", request) !== null;
	Object.defineProperties(request, {
		[keepBodySymbol]: {
			configurable: true,
			value: () => kept && copy()
		},
		arrayBuffer: {
			configurable: true,
			value: copy
		},
		bytes: {
			configurable: true,
			value: async () => new Uint8Array(await copy())
		},
		text: {
			configurable: true,
			value: async () => new TextDecoder().decode(await bytes())
		},
		json: {
			configurable: true,
			value: async () => JSON.parse(new TextDecoder().decode(await bytes()))
		},
		blob: {
			configurable: true,
			value: async () => (await asResponse()).blob()
		},
		formData: {
			configurable: true,
			value: async () => (await asResponse()).formData()
		},
		body: {
			configurable: true,
			get: () => replays() ? replay() : Reflect.get(proto, "body", request)
		},
		bodyUsed: {
			configurable: true,
			get: () => kept ? false : Reflect.get(proto, "bodyUsed", request)
		},
		clone: {
			configurable: true,
			value: () => replays() ? cloneRequest(request, { body: replay() }) : clone()
		}
	});
}
function getUniversal(subject) {
	return universalSymbol in subject ? subject[universalSymbol] : subject;
}
function getUniversalProp(subject, prop, defaultValue) {
	if (prop in subject) return subject[prop];
	if (universalSymbol in subject) return subject[universalSymbol][prop];
	return defaultValue;
}
function enhance(middleware, options) {
	const { immutable, ...rest } = options;
	const m = immutable === false ? middleware : cloneFunction(middleware);
	for (const [key, value] of Object.entries(rest)) if (key in optionsToSymbols) m[optionsToSymbols[key]] = value;
	if (typeof options.name === "string") {
		const descriptor = Object.getOwnPropertyDescriptor(m, "name");
		if (!descriptor || descriptor.configurable) Object.defineProperty(m, "name", {
			value: options.name,
			configurable: true
		});
	}
	return m;
}
function ordered(middlewares) {
	return Array.from(middlewares).sort((a, b) => getUniversalProp(a, orderSymbol, 0) - getUniversalProp(b, orderSymbol, 0));
}
function cloneFunction(originalFn) {
	const extendedFunction = function(...args) {
		return Reflect.apply(Object.getPrototypeOf(extendedFunction), this, args);
	};
	Object.setPrototypeOf(extendedFunction, originalFn);
	Object.defineProperty(extendedFunction, "name", {
		value: originalFn.name,
		configurable: true
	});
	return extendedFunction;
}
function bindUniversal(universal, fn, wrapper) {
	const unboundFn = unboundSymbol in fn ? fn[unboundSymbol] : fn;
	const self = {
		[universalSymbol]: universal,
		[unboundSymbol]: unboundFn
	};
	const boundFn = unboundFn.bind(self);
	Object.assign(boundFn, self);
	return wrapper ? wrapper(boundFn) : boundFn;
}
function isHandler(m) {
	const order = getUniversalProp(m, orderSymbol);
	const path = getUniversalProp(m, pathSymbol);
	if (typeof order === "number") return order === 0;
	return Boolean(path);
}
function runsOf(middleware) {
	return getUniversalProp(middleware, runsSymbol) ?? (getUniversalProp(middleware, orderSymbol, 0) > 0 ? "after-response" : "until-response");
}
function newListState() {
	return {
		pending: [],
		handedOver: false
	};
}
async function applyAll(pending, response) {
	for (const responseFunction of pending) {
		response = withMutableHeaders(response);
		const replacement = await responseFunction(response);
		if (replacement) {
			cancelReplacedBody(response, replacement);
			response = replacement;
		}
	}
	return response;
}
function compileList(middlewares, universalOf) {
	const runs = middlewares.map(runsOf);
	const ums = middlewares.map(universalOf);
	const names = middlewares.map((m) => getUniversalProp(m, nameSymbol) ?? (getUniversal(m).name || void 0));
	const lateResponse = (j, result, state2) => {
		cancelReplacedBody(result, state2.answer);
		if (runs[j] === "after-response") throw new TypeError(`The middleware ${names[j] ?? "(unnamed)"} runs once a Response exists (a positive \`order\`, or \`runs: "after-response"\`), so it can't return a Response. Return a response function, or give it a negative \`order\` or \`runs: "until-response"\`.`);
	};
	const collect = (state2, responseFunction) => {
		state2.pending.push(responseFunction);
		if (state2.handedOver) return void 0;
		state2.handedOver = true;
		return (response) => applyAll(state2.pending, response);
	};
	const answer = async (i, response, state2, request, context, runtime) => {
		state2.answer = response;
		for (let j = i + 1; j < middlewares.length; j++) {
			if (runs[j] === "until-response") continue;
			const result = await ums[j](request, context, runtime);
			if (result instanceof Response) lateResponse(j, result, state2);
			else if (typeof result === "function") state2.pending.push(result);
			else if (result !== null && typeof result === "object") context = result;
		}
		return state2.handedOver ? response : applyAll(state2.pending, response);
	};
	return {
		names,
		async run(i, state2, request, context, runtime) {
			if (state2.answer) return void 0;
			keepBody(request);
			if (runs[i] === "after-response") return collect(state2, async (response) => {
				state2.answer ??= response;
				const result2 = await ums[i](request, state2.context ?? context, runtime);
				if (typeof result2 === "function") return result2(response);
				if (result2 instanceof Response) lateResponse(i, result2, state2);
				else if (result2 !== null && typeof result2 === "object") state2.context = result2;
			});
			const result = await ums[i](request, context, runtime);
			if (result instanceof Response) return answer(i, result, state2, request, context, runtime);
			if (typeof result === "function") return collect(state2, result);
			return result;
		}
	};
}
function toSteps(middlewares, universalOf) {
	const list = compileList(middlewares, universalOf);
	const states = /* @__PURE__ */ new WeakMap();
	return middlewares.map((_, i) => {
		const step = async (request, context, runtime) => {
			const keyed = context !== null && typeof context === "object";
			let state2 = i === 0 || !keyed ? void 0 : states.get(context);
			if (!state2) {
				state2 = newListState();
				if (keyed) states.set(context, state2);
			}
			const result = await list.run(i, state2, request, context, runtime);
			if (result !== null && typeof result === "object" && !(result instanceof Response)) states.set(result, state2);
			return result;
		};
		const name = list.names[i];
		return name ? enhance(step, {
			name,
			immutable: false
		}) : step;
	});
}
function pipe$1(...a) {
	const list = compileList(ordered(a), (m) => getUniversal(m));
	const length = a.length;
	const fn = async function pipeInternal(request, context, runtime) {
		const state2 = newListState();
		let current = context ?? {};
		let contextReturned = false;
		let responseFunction;
		for (let i = 0; i < length; i++) {
			const result = await list.run(i, state2, request, current, runtime);
			if (result instanceof Response) return responseFunction ? await responseFunction(result) ?? result : result;
			if (typeof result === "function") responseFunction = result;
			else if (result !== null && typeof result === "object") {
				current = result;
				contextReturned = true;
			}
		}
		if (!responseFunction) return contextReturned ? current : void 0;
		if (contextReturned && context) Object.assign(context, current);
		return responseFunction;
	};
	if (!this?.noCast) {
		const lastMiddleware = a.at(-1);
		if (lastMiddleware && universalSymbol in lastMiddleware) return bindUniversal(fn, lastMiddleware);
	}
	return fn;
}
function tryDecode(str, decoder) {
	try {
		return decoder(str);
	} catch {
		return str.replace(/(?:%[0-9A-Fa-f]{2})+/g, (match2) => {
			try {
				return decoder(match2);
			} catch {
				return match2;
			}
		});
	}
}
function decodePath(path) {
	if (!path.includes("%")) return path;
	return tryDecode(path.replace(/%25/g, "%2525"), decodeURI);
}
function encodePath(path) {
	return path.replace(/[\0- "#<>?^`{}\x7F-\uFFFC]+/g, encodeURIComponent);
}
function decodePattern(pattern) {
	if (!pattern.includes("%")) return pattern;
	return pattern.replace(/(?:%[0-9A-Fa-f]{2})+/g, (run) => encodePath(decodePath(run)).replace(/[()*\\]/g, "\\$&"));
}
function decodeParam(value) {
	return value.includes("%") ? tryDecode(value, decodeURIComponent) : value;
}
function decodeParams(params) {
	const out = {};
	for (const key in params) out[key] = decodeParam(params[key]);
	return out;
}
const NullProtoObj = /* @__PURE__ */ (() => {
	const e = function() {};
	return e.prototype = /* @__PURE__ */ Object.create(null), Object.freeze(e.prototype), e;
})();
function createRouter() {
	return {
		root: { key: "" },
		static: new NullProtoObj()
	};
}
const UNNAMED_GROUP_PREFIX = "__rou3_unnamed_";
const ESCAPED_GROUP_PREFIX = "__rou3_esc_";
function toUnnamedGroupKey(key) {
	return typeof key === "string" ? toGroupName(key) : `${UNNAMED_GROUP_PREFIX}${key}`;
}
function toGroupName(name) {
	return /^(?!__rou3_|_\d)[A-Za-z_]\w*$/.test(name) ? name : ESCAPED_GROUP_PREFIX + name.replace(/[_-]/g, (c) => c === "_" ? "__" : "_h");
}
function fromGroupName(key) {
	if (key.charCodeAt(0) !== 95) return key;
	if (key.startsWith("__rou3_esc_")) return key.slice(11).replace(/__|_h/g, (c) => c === "__" ? "_" : "-");
	return key.startsWith("__rou3_unnamed_") ? key.slice(15) : key;
}
function emptyParam(m, segments) {
	const pMap = m.paramsMap;
	const params = pMap && getMatchParams(segments, pMap, m.suffix);
	return !!pMap?.some(([, name, , empty]) => !empty && name > ":" && /(^|\/)(\/|$)/.test(params[name]));
}
function matchesZero(m) {
	const last = m.paramsMap[m.paramsMap.length - 1];
	return last[2] || !!last[3] && !last[5];
}
function splitPath(path) {
	const s = path.split("/");
	s.shift();
	return s;
}
function methodEntries(methods, method, reverse) {
	let own = methods[method];
	let any = method ? methods[""] : void 0;
	if (reverse) {
		own &&= own.slice().reverse();
		any &&= any.slice().reverse();
	}
	return own && any ? any.concat(own) : own || any;
}
function reverseVariants(entries) {
	let out;
	for (let i = 0, j; i < entries.length; i = j) {
		const token = entries[i].variants;
		for (j = i + 1; token && entries[j]?.variants === token; j++);
		if (j - i > 1) (out ??= entries.slice()).splice(i, j - i, ...entries.slice(i, j).reverse());
	}
	return out || entries;
}
function setParam(params, key, value, join) {
	params[key] = join && params[key] !== void 0 ? params[key] + "/" + value : value;
}
function getMatchParams(segments, paramsMap, suffix, slash) {
	const params = new NullProtoObj();
	const end = suffix ? segments.length - suffix[1] : segments.length;
	for (const [index, name, optional, , , join] of paramsMap) {
		if (~index >= end && (optional || !slash)) continue;
		const segment = index < 0 ? segments.slice(~index, end).join("/") : segments[suffix && index > suffix[0] ? index - suffix[0] - 1 + end : index];
		if (typeof name === "string") {
			setParam(params, name, segment, join);
			if (index < 0 && optional && !join) params._ = segment;
		} else {
			const match2 = segment.match(name);
			if (match2) {
				for (const key in match2.groups) if (match2.groups[key] !== void 0) setParam(params, fromGroupName(key), match2.groups[key], join);
			}
		}
	}
	return params;
}
function encodeEscapes(path) {
	if (!path.includes("\\")) return path;
	return path.replace(/\\([:(){}\\])/g, (_, c) => "�" + ESCAPABLE.indexOf(c));
}
function decodeEscapes(segment, prefix2) {
	return segment.replace(/\uFFFD([0-5])/g, (_, i) => prefix2 + ESCAPABLE[i]);
}
const ESCAPABLE = ":(){}\\";
function segmentKey(segment) {
	if (segment === "*" || segment.startsWith("**")) return 2;
	if (segment.includes(":") || segment.includes("(") || segmentWildcards(segment).length > 0) return 1;
	if (segment.includes("\\")) segment = segment.replace(/\\([\s\S])/g, "$1");
	if (segment.includes("�")) segment = decodeEscapes(segment, "");
	return encodeLiteral(segment);
}
function encodeLiteral(text) {
	return /[\0- "#<>?^`{}\x7F-\uFFFC]/.test(text) ? text.replace(/[\0- "#<>?^`{}\x7F-\uFFFC]+/g, (run) => encodeURIComponent(run.replace(/[\uD800-\uDFFF]/gu, "�"))) : text;
}
function checkConstraints(route2) {
	if (!/[\t\n\r\\({}\uFFFD-\uFFFF]/.test(route2)) return;
	if (/[\t\n\r\uFFFD-\uFFFF]/.test(route2)) invalidSyntax("a tab, LF, CR (use %09, %0A, %0D) or U+FFFD-U+FFFF char", route2);
	let s = route2.replace(/\\([^/])/g, (_, c) => c > "0" && c <= "9" ? "\0" : "_");
	while (s !== (s = s.replace(/\([^()/]*\)/g, (group) => {
		if (/[$^]|^\(\?<?[=!]/.test(group.replace(/\[[^\]]*\]/g, "")) || group.includes("\0")) invalidSyntax("an anchor, look-around, backreference or capturing group in a constraint", route2);
		if (classSetOp(group)) invalidSyntax("a `--` / `&&` in a class of a constraint", route2);
		return group[1] === "?" && group[2] !== "<" ? "" : "\0";
	})));
	if (s.includes("(")) throw new Error(`rou3: a \`(\` must close in its own segment, escape a literal one as \`\\(\` (${route2})`);
	if (s.includes("\\")) invalidSyntax("a `\\` must escape a char of its segment", route2);
	if (/[{}]/.test(s.replace(/\{[^{}]*\}/g, ""))) invalidSyntax("unbalanced or nested `{}`", route2);
}
function classSetOp(s) {
	let found = false;
	while (!found && /--|&&/.test(s) && s !== (s = s.replace(/\[[^[\]]*\]/g, (k) => {
		found ||= /--|&&/.test(k);
		return "_";
	})));
	return found;
}
function starGroups(path) {
	if (!path.includes("(.*)")) return [path];
	let count = 0;
	let unnamed;
	return [path.replace(/\\[\s\S]|(:[A-Za-z_]\w*)?\((?!\?)(\.\*\)(?!\*))?/g, (m, name, star, at) => {
		if (m[0] === "\\" || !star) {
			if (m[0] === "(") count++;
			return m;
		}
		if (name) {
			const k = count;
			unnamed = (index) => index === k ? name.slice(1) : index > k ? index - 1 : index;
		} else count++;
		return /(^|[^\\])(\\\\)*([)*}?]|:[A-Za-z_]\w*)\{?$/.test(path.slice(0, at)) ? "￿*" : "*";
	}), unnamed];
}
function absolutePattern(path) {
	return /^[/{]/.test(path) ? path : `/${path}`;
}
function dotSegments(path) {
	if (!DOT_SEGMENT.test(path)) return path;
	const s = path.split("/");
	const out = [s[0]];
	let dot = false;
	for (let i = 1; i < s.length; i++) {
		const m = /^(?:\.|%2e)(\.|%2e)?$/i.exec(s[i]);
		if (m) {
			if (m[1] && (out.length > 1 || out[0]) && !isText(out.pop())) invalidSyntax(DOT_SEGMENT_NEXT_TO, path);
			dot = true;
			continue;
		}
		if (dot && /^[:*(]/.test(s[i])) invalidSyntax(DOT_SEGMENT_NEXT_TO, path);
		out.push(s[i]);
		dot = false;
	}
	if (dot) out.push("");
	return out.join("/");
}
const isText = (segment) => typeof segmentKey(segment = encodeEscapes(segment)) === "string" && !/[{}]|(^|[^\\])\?/.test(segment);
const DOT_SEGMENT = /(?:^|\/)(?:\.|%2e){1,2}(?=\/|$)/i;
const DOT_SEGMENT_NEXT_TO = "`.` / `..` segment next to a param, catch-all or group";
function invalidSyntax(what, route2) {
	throw new Error(`rou3: ${what} (${route2})`);
}
const MISPLACED_MODIFIER = "misplaced `?` / `+` / `*`: `?` follows `:name` or `:name(…)`, `+` / `*` a whole-segment `:name`, none a catch-all (`(.*)` too); escape a literal one with `\\`";
const PARAM_MODIFIER = /^(.*)(:[A-Za-z_]\w*(?:\([^)]*\))?)([?+*])$/;
function expandModifiers(segments, input) {
	for (let i = 0; i < segments.length; i++) {
		const last = segments[i].charCodeAt(segments[i].length - 1);
		if (last !== 63 && last !== 43 && last !== 42) continue;
		const m = segments[i].match(PARAM_MODIFIER);
		if (!m) continue;
		const pre = segments.slice(0, i);
		const suf = segments.slice(i + 1);
		const without = "/" + pre.concat(m[1] || [], suf).join("/");
		if (m[3] === "?" && m[1] !== "**") {
			if (typeof segmentKey(m[1]) !== "string") continue;
			return ["/" + pre.concat(m[1] + m[2], suf).join("/"), without];
		}
		if (m[1] || m[2].includes("(")) invalidSyntax(MISPLACED_MODIFIER, input);
		const wc = "/" + pre.concat("**" + m[2], suf).join("/");
		return m[3] === "+" ? [wc] : [wc, without];
	}
}
function splitStar(segments, input) {
	for (let i = 0; i < segments.length; i++) {
		const segment = segments[i];
		const at = segment.startsWith("**") || segment === "*" ? [] : segmentWildcards(segment);
		if (at.length === 0) continue;
		for (let j = i + 1; j < segments.length && at.length === 1; j++) if (!segments[j].startsWith("**") && segments[j] !== "*") at.push(...segmentWildcards(segments[j]));
		if (at.length > 1) {
			if (at.some((x, k) => at[k + 1] === x + 1)) invalidSyntax(MISPLACED_MODIFIER, input);
			oneCatchAll(input);
		}
		const pre = segments.slice(0, i);
		const post = segments.slice(i + 1);
		const head = segment.slice(0, at[0]);
		const tail = segment.slice(at[0] + 1);
		if (!head) return [
			[pre.concat("**", segment, post)],
			i,
			false
		];
		if (!tail) return [
			[pre.concat(segment, "**", post), segments],
			i + 1,
			true
		];
		return [
			[pre.concat(head + "*", "**", "*" + tail, post), segments],
			i + 1,
			true
		];
	}
}
function oneCatchAll(input) {
	throw new Error(`rou3: a route can have only one \`*\`, \`**\`, \`:name+\` or \`:name*\` (${input})`);
}
function splitRoute(path) {
	const s = splitPath(path);
	while (s[s.length - 1] === "") s.pop();
	if (path.includes("**")) {
		for (let i = 0; i < s.length; i++) if (/^\*\*[^:{}]/.test(s[i])) s.splice(i, 1, ...s[i][2] === "*" ? ["**", s[i].slice(2)] : [s[i].slice(1)]);
	}
	return s;
}
function expandedRouteId(path) {
	if (path.charCodeAt(0) !== 47) return `{${expandedRouteId(`/${path}`)}`;
	return "/" + splitRoute(encodeEscapes(path)).map((segment) => {
		const key = segmentKey(segment);
		return typeof key === "string" ? key : segment;
	}).join("/");
}
function addName(names, name, input) {
	if (names.includes(name) || !/^[A-Za-z_]\w*$/.test(name)) invalidSyntax(`${names.includes(name) ? "duplicate" : "invalid"} param name "${decodeEscapes(name.replace(/\\(?=[\w$\x80-\ufffc])(?![^(]*\))/g, ""), "\\")}"`, input);
	names.push(name);
	return name;
}
function segmentWildcards(segment) {
	const at = [];
	let depth = 0;
	for (let i = 0; i < segment.length; i++) {
		const ch = segment.charCodeAt(i);
		if (ch === 92) i++;
		else if (ch === 40) depth++;
		else if (ch === 41 && depth > 0) depth--;
		else if (ch === 42 && depth === 0) at.push(i);
	}
	return at;
}
function scanFirstGroup(path) {
	let i = 0;
	let depth = 0;
	for (; i < path.length; i++) {
		const c = path.charCodeAt(i);
		if (c === 92) i++;
		else if (c === 40) depth++;
		else if (c === 41 && depth > 0) depth--;
		else if (c === 123 && depth === 0) break;
	}
	if (i >= path.length) return;
	let j = i + 1;
	depth = 0;
	for (; j < path.length; j++) {
		const c = path.charCodeAt(j);
		if (c === 92) j++;
		else if (c === 40) depth++;
		else if (c === 41 && depth > 0) depth--;
		else if (c === 125 && depth === 0) break;
	}
	if (j >= path.length) return;
	const mod2 = path[j + 1];
	const hasMod = mod2 === "?" || mod2 === "+" || mod2 === "*";
	return [
		path.slice(0, i),
		path.slice(i + 1, j).replace(NAME_CHAR, "\\$&"),
		path.slice(j + (hasMod ? 2 : 1)).replace(NAME_CHAR, "\\$&"),
		hasMod ? mod2 : void 0
	];
}
const NAME_CHAR = /^[\w$\x80-￼]/;
function expandGroupDelimiters(path, input = path) {
	if (!path.includes("{")) return;
	const group = scanFirstGroup(path);
	if (!group) return;
	const [pre, body, suf, mod2] = group;
	if (mod2 === "+" || mod2 === "*") invalidSyntax(`unsupported \`{}${mod2}\``, input);
	if (mod2 === "?" && /^(?!\*\*)./.test(pre.slice(pre.lastIndexOf("/") + 1)) && /^:[A-Za-z_]\w*(\([^)]*\))?$/.test(body) && (!suf || suf[0] === "/")) return [pre + body + "?" + suf];
	const full = joinGroup(joinGroup(pre, body, input), suf, input);
	const expanded = mod2 ? [full, joinGroup(pre, suf, input)] : [full];
	if (expanded.some((e) => DOT_SEGMENT.test(e))) invalidSyntax(DOT_SEGMENT_NEXT_TO, input);
	if (pre) return expanded;
	if (mod2 && body.charCodeAt(0) === 47 && suf && !/^\{?\//.test(suf)) invalidSyntax("text after a leading `{/...}?`", input);
	return expanded.map(absolutePattern);
}
function joinGroup(a, b, input) {
	const m = /(?<!\\)(\\\\)*((?<!\*\*):\w+|\([^/]*[^\\]\)|\*)([(?+*\uFFFF])$/.exec(a + b[0]);
	if (m) {
		if (m[3] === "￿") return a + b;
		if (m[3] > "(") invalidSyntax(MISPLACED_MODIFIER, input);
		if (m[2] > "*") a += "([^\\x2f]+?)";
	}
	return a + (b.charCodeAt(0) === 65535 ? b.slice(1) : b);
}
function getParamRegexp(segment, unnamedStart, names, input, groupKey = toUnnamedGroupKey) {
	let _i = unnamedStart;
	let _o;
	let _s = "", _d = 0, _e = -1, _g = 0, _r = 0;
	const _c = [];
	for (let j = 0; j < segment.length; j++) {
		const c = segment.charCodeAt(j);
		if (_d === 0) {
			if (c === 65535) {
				_s += "￿";
				continue;
			}
			if (c === 58) _e = j + 1 + addName(names, /^[\w$\x80-\ufffc]*/.exec(segment.slice(j + 1))[0], input).length;
			else if (c === 40 && /[?)]/.test(segment[j + 1])) invalidSyntax("empty or `(?` group", input);
			else if (c === 63 || c === 43 || c === 42 && j === _e) {
				if (c === 63 && j === segment.length - 1 && PARAM_MODIFIER.test(segment)) {
					_s += "?";
					_r--;
					continue;
				}
				invalidSyntax(MISPLACED_MODIFIER, input);
			} else if (c === 42) {
				_e = j + 1;
				_s += "([^/]*)";
				_r--;
				continue;
			}
		} else if (c === 58) {
			_s += "￾:";
			continue;
		}
		if (c === 40) {
			if (_d++ === 0) _g = j;
		} else if (c === 41 && _d > 0) {
			if (--_d === 0) {
				_e = j + 1;
				const p2 = segment.slice(_g + 1, j);
				if (p2 !== "[^\\x2f]+?") _c.push(p2);
			}
		} else if (_d === 0 && c === 65533 && /[34]/.test(segment[j + 1])) {
			_s += encodeLiteral("{}"[+segment[++j] - 3]);
			_r += 768;
			continue;
		} else if (_d === 0 && /[\0- "#$).<>?[-^`{-}\x7F-\uFFFC]/.test(segment[j])) {
			const esc = c === 92 && j + 1 < segment.length ? 1 : 0;
			const ch = segment.slice(j + esc, j + esc + (segment.codePointAt(j + esc) > 65535 ? 2 : 1));
			const encoded = encodeLiteral(ch);
			j += esc + ch.length - 1;
			_s += encoded !== ch ? encoded : esc && ch !== "*" ? "￾" + ch : "\\" + ch;
			_r += encoded.length * 256;
			continue;
		}
		if (_d === 0 && j >= _e && segment.charCodeAt(j - 1) !== 65533) _r += 256;
		_s += segment[j];
	}
	const regex = decodeEscapes(_s.replace(/(?<!\uFFFE):([A-Za-z_]\w*)(?:\(([^)]*)\))?(\?$)?/g, (m, id, p2, o, i, s) => {
		const group = `(?<${toGroupName(id)}>${p2 && (p2 != "[^\\x2f]+?" || !/[(\uFFFF]/.test(s[i + m.length])) ? p2 : "[^/]+?"})`;
		return o ? (_o = id, `(?:${group})?`) : group;
	}).replace(/\((?![?<])/g, () => `(?<${groupKey(_i++)}>`), "￾").replace(/\uFFFE([\s\S])|\uFFFF/g, (_, c = "") => /[.*+?^${}()|[\]\\]/.test(c) ? `\\${c}` : c);
	const regexp = new RegExp(`^${regex}$`);
	for (const p2 of _c) _r += new RegExp(`^(?:${decodeEscapes(p2, "\\")})$`).test("") ? -1 : 1;
	return [
		regexp,
		_i,
		_o,
		_r
	];
}
function linearRegExp(regexp) {
	let source = regexp.source;
	if (!source.includes("[^/]+?)")) return regexp;
	let head = "";
	source = source.replace(/(\(\?<\w+>\[\^\/\]\*\))((?:\\[\s\S]|[^\\()]|(?:\(\?:)?\(\?<\w+>\[\^\/\]\+\?\)(?:\)\?)?)*)\$$/, (all, star, rest) => {
		if (!rest.includes("+?")) return all;
		head = `(?=[^/]*$(?<=(${rest.replace(/((?:\\[\s\S]|[^\\()])+)(?=\()|(\(\?:)?\(\?<\w+>\[\^\/\]\+\?\)(?:\)\?)?/g, (_, L, opt) => L ? L + upTo(L, true) : opt ? "" : "[^/]")})))`;
		return `${star}(?=\\1$)${rest}$`;
	});
	source = source.replace(/\[\^\/\]\+\?\)((?:\\[\s\S]|[^\\()])*)(?=(?:\(\?:)?\(\?<\w+>\[\^\/\](?:\+\?|\*)\))/g, (_, L) => `[^/]${L && upTo(L)})${L}`);
	return source === regexp.source ? regexp : new RegExp(`^${head}${source.slice(1)}`);
}
const upTo = (L, back) => L.replace(/^\\/, "").length < 2 ? `[^/${L}]*` : back ? `(?:[^/](?<!${L}))*` : `(?:(?!${L})[^/])*`;
function addRoute(ctx, method = "", path, data) {
	method = method.toUpperCase();
	path = absolutePattern(path);
	checkConstraints(path);
	const resolved = dotSegments(path);
	const [route2, unnamed] = starGroups(resolved);
	variants = void 0;
	_add(ctx, method, route2, data, unnamed && expandedRouteId(resolved), path, unnamed);
}
let variants;
function _add(ctx, method, path, data, route2, input = path, unnamed = same) {
	const groupExpanded = expandGroupDelimiters(path, input);
	if (groupExpanded) {
		if (groupExpanded[1] !== void 0) {
			route2 ??= expandedRouteId(path);
			variants ??= {};
		}
		_add(ctx, method, groupExpanded[0], data, route2, input, unnamed);
		if (groupExpanded[1] !== void 0) _add(ctx, method, groupExpanded[1], data, route2, input, /[*(]/.test(path) ? skipGroup(path, input, unnamed) : unnamed);
		return 0;
	}
	path = encodeEscapes(path);
	const segments = splitRoute(path);
	const expanded = expandModifiers(segments, input);
	if (expanded) {
		route2 ??= expandedRouteId(path);
		variants ??= {};
		let count = 0;
		for (const p2 of expanded) count = _add(ctx, method, p2, data, route2, input, unnamed);
		return count;
	}
	const star = path.includes("*");
	const split2 = star ? splitStar(segments, input) : void 0;
	if (split2) {
		const [routes, join, head] = split2;
		if (routes.length > 1) {
			route2 ??= expandedRouteId(path);
			variants ??= {};
		}
		let count = 0;
		for (const r of routes) count = _insert(ctx, method, r, data, route2, input, unnamed, star, r === segments ? -1 : join, head);
		return count;
	}
	return _insert(ctx, method, segments, data, route2, input, unnamed, star);
}
function _insert(ctx, method, segments, data, route2, input, unnamed, star, join = -1, head) {
	let node = ctx.root;
	let _unnamedParamIndex = 0;
	const paramsMap = [];
	const paramsRegexp = [];
	let rank = 0;
	const names = [];
	let named = false;
	const captureKey = (n) => {
		const k = unnamed(n);
		if (typeof k === "string" && !named) {
			named = true;
			addName(names, k, input);
		}
		return k;
	};
	let suffix;
	let wildcardIndex = -1;
	const trail = star ? [] : void 0;
	for (let i = 0; i < segments.length; i++) {
		let segment = segments[i];
		const key2 = segmentKey(segment);
		if (key2 === 2) {
			if (suffix) oneCatchAll(input);
			trail?.push(node);
			if (!node.wildcard) node.wildcard = { key: "**" };
			node = node.wildcard;
			const empty = segment.length === 1 || i === join;
			paramsMap.push([
				-(i + 1),
				i === join ? String(captureKey(head ? _unnamedParamIndex - 1 : _unnamedParamIndex++)) : segment.length === 2 ? (addName(names, "_", input), String(unnamed(_unnamedParamIndex++))) : empty ? String(captureKey(_unnamedParamIndex++)) : addName(names, segment.slice(3), input),
				segment.length === 2 && !(i === join && segments[i + 1]?.charCodeAt(0) !== 42),
				empty,
				void 0,
				i === join
			]);
			if (i === segments.length - 1) break;
			suffix = [];
			wildcardIndex = i;
			continue;
		}
		if (key2 === 1) {
			if (suffix) suffix.push(1);
			else {
				trail?.push(node);
				if (!node.param) node.param = { key: "*" };
				node = node.param;
			}
			if (!/^:[A-Za-z_]\w*$/.test(segment)) {
				const tail = i === join + 1 && segment.charCodeAt(0) === 42;
				const [source, nextIndex, inPlace, segmentRank] = getParamRegexp(segment, _unnamedParamIndex - (tail ? 1 : 0), names, input, (n) => toUnnamedGroupKey(captureKey(n)));
				_unnamedParamIndex = nextIndex;
				const regexp = paramsRegexp[i] = linearRegExp(source);
				rank += segmentRank;
				if (!suffix) node.hasRegexParam = true;
				paramsMap.push([
					i,
					regexp,
					false,
					/^(?!(?:[\s\S]*:\w+(?![\w?])){2})(?:\*|:[A-Za-z_]\w*)+\??$/.test(segment),
					inPlace,
					tail
				]);
			} else paramsMap.push([
				i,
				addName(names, segment.slice(1), input),
				false
			]);
			continue;
		}
		if (segment.includes("?") && /(^|[^\\])\?/.test(segment)) invalidSyntax(MISPLACED_MODIFIER, input);
		segment = segments[i] = key2;
		if (suffix) {
			suffix.push(segment);
			continue;
		}
		trail?.push(node);
		const child = node.static?.[segment];
		if (child) node = child;
		else {
			const staticNode = { key: segment };
			if (!node.static) node.static = new NullProtoObj();
			node.static[segment] = staticNode;
			node = staticNode;
		}
	}
	if (suffix) {
		for (const n of trail) n.hasSuffix = true;
		node = node.suffix ??= { key: "" };
		for (let j = suffix.length - 1; j >= 0; j--) {
			const edge = suffix[j];
			if (edge === 1) node = node.param ??= { key: "*" };
			else node = (node.static ??= new NullProtoObj())[edge] ??= { key: edge };
		}
	}
	const hasParams = paramsMap.length > 0;
	const key = "/" + segments.join("/");
	const methods = node.methods ??= new NullProtoObj();
	(methods[method] ??= []).push({
		data: data ?? null,
		paramsRegexp,
		paramsMap: hasParams ? paramsMap : void 0,
		route: route2 ?? key,
		suffix: suffix && [wildcardIndex, suffix.length],
		variants,
		rank: rank / 2 ** 32
	});
	if (!hasParams) ctx.static[segments.length > 0 ? key : ""] = node;
	return _unnamedParamIndex;
}
const same = (index) => index;
function skipGroup(path, input, unnamed = same) {
	const [pre, body] = scanFirstGroup(path);
	if (!/[*(]/.test(body) && !pre.endsWith("*")) return unnamed;
	const count = (p2) => _add(createRouter(), "", p2, void 0, void 0, input);
	const before = count(pre);
	const skip = count(absolutePattern(joinGroup(pre, body, input))) - before;
	return skip ? (index) => unnamed(index < before ? index : index + skip) : unnamed;
}
function collectSuffix(node, method, segments, start, pos, matches, reverse) {
	const match2 = node.methods && methodEntries(node.methods, method, reverse);
	if (match2) {
		const end = pos + 1;
		const weighted = [];
		for (const m of reverse ? match2 : reverseVariants(match2)) {
			const w = m.suffix[0];
			let weight = 0;
			for (const [index, , optional, empty] of m.paramsMap) if (index < 0 && !optional) weight = end > start ? empty ? 2 : 4 : -1;
			const regexps = m.paramsRegexp;
			for (let i = 0; i < regexps.length && weight >= 0; i++) if (regexps[i]) weight = regexps[i].test(segments[i > w ? i - w - 1 + end : i]) ? weight + (m.paramsMap.find((e) => e[0] === i)[3] ? 1 : 4) : -1;
			if (weight >= 0) weighted.push([m, weight + m.rank]);
		}
		for (const [m] of weighted.sort((a, b) => a[1] - b[1])) matches.push(m);
	}
	if (pos >= start) {
		if (node.param) collectSuffix(node.param, method, segments, start, pos - 1, matches, reverse);
		const staticChild = node.static?.[segments[pos]];
		if (staticChild) collectSuffix(staticChild, method, segments, start, pos - 1, matches, reverse);
	}
}
function hasSuffixMatch(node, method, segments, index) {
	const trie = node.wildcard?.suffix;
	if (trie && (trie.param || trie.static?.[segments[segments.length - 1]])) {
		const matches = [];
		collectSuffix(trie, method, segments, index, segments.length - 1, matches);
		if (matches.length > 0) return true;
	}
	if (index < segments.length) {
		const staticChild = node.static?.[segments[index]];
		if (staticChild?.hasSuffix && hasSuffixMatch(staticChild, method, segments, index + 1)) return true;
		if (node.param?.hasSuffix && hasSuffixMatch(node.param, method, segments, index + 1)) return true;
	}
	return false;
}
function rankFromEnd(matches, segments) {
	const n = segments.length;
	return matches.sort((a, b) => {
		for (let p2 = n - 1; p2 >= 0; p2--) {
			const x = kindAt(a, n, p2);
			const y = kindAt(b, n, p2);
			if (x < 0 && y < 0) p2 = ~Math.min(x, y);
			else if (Math.max(x, 0) !== Math.max(y, 0)) return Math.max(x, 0) - Math.max(y, 0);
		}
		return 0;
	});
}
function kindAt(m, n, p2) {
	const suffix = m.suffix;
	const end = suffix ? n - suffix[1] : n;
	for (const [index, name, , plain] of m.paramsMap || []) if (index < 0) {
		if (p2 >= ~index && p2 < end) return index;
	} else if ((suffix && index > suffix[0] ? index - suffix[0] - 1 + end : index) === p2) return typeof name === "string" || plain ? 0 : 2;
	return 3;
}
function _findRanked(ctx, method, segments, reverse) {
	let matches = _findAll(ctx.root, method, segments, 0, [], reverse);
	if (segments.includes("")) matches = matches.filter((m) => !emptyParam(m, segments));
	if (ctx.root.hasSuffix && matches.some((m) => m.suffix)) rankFromEnd(matches, segments);
	return matches;
}
function _findAll(node, method, segments, index, matches = [], reverse) {
	const segment = segments[index];
	if (node.wildcard) {
		const match2 = node.wildcard.methods && methodEntries(node.wildcard.methods, method, reverse);
		if (match2) pushSorted(matches, index < segments.length ? match2 : match2.filter((m) => matchesZero(m)));
		if (node.wildcard.suffix) collectSuffix(node.wildcard.suffix, method, segments, index, segments.length - 1, matches, reverse);
	}
	if (node.param && index < segments.length) {
		const start = matches.length;
		_findAll(node.param, method, segments, index + 1, matches, reverse);
		if (node.param.hasRegexParam) {
			for (let r = matches.length - 1; r >= start; r--) if (matches[r].paramsRegexp[index]?.test(segment) === false) matches.splice(r, 1);
		}
	}
	if (index < segments.length) {
		const staticChild = node.static?.[segment];
		if (staticChild) _findAll(staticChild, method, segments, index + 1, matches, reverse);
	}
	if (index === segments.length && node.methods) {
		const match2 = methodEntries(node.methods, method, reverse);
		if (match2) pushSorted(matches, match2);
	}
	return matches;
}
function pushSorted(matches, match2, reverse) {
	if (match2.length > 1) match2 = match2.map((m) => {
		let w = m.rank;
		const { paramsRegexp: rx, paramsMap: pm } = m;
		for (let i = 0; i < rx.length; i++) if (rx[i]) w += 2;
		const last = pm?.[pm.length - 1];
		if (last && !last[2]) w += last[0] < 0 && last[3] ? 1 : 2;
		return [m, w];
	}).sort((a, b) => a[1] - b[1]).map((e) => e[0]);
	for (const m of match2) matches.push(m);
}
function findRoute(ctx, method = "", path, opts) {
	const slash = path.charCodeAt(path.length - 1) === 47;
	if (slash) path = path.slice(0, -1);
	const staticNode = ctx.static[path];
	if (staticNode && staticNode.methods) {
		const staticMatch = staticNode.methods[method] || staticNode.methods[""];
		if (staticMatch !== void 0) return { data: staticMatch[0].data };
	}
	const segments = splitPath(path);
	let match2;
	if (segments.includes("") || ctx.root.hasSuffix && hasSuffixMatch(ctx.root, method, segments, 0)) {
		const matches = _findRanked(ctx, method, segments, true);
		match2 = matches[matches.length - 1];
	} else match2 = _lookupTree(ctx.root, method, segments, 0);
	if (match2 === void 0) return;
	return {
		data: match2.data,
		params: match2.paramsMap ? getMatchParams(segments, match2.paramsMap, match2.suffix, slash) : void 0
	};
}
function _lookupTree(node, method, segments, index) {
	if (index === segments.length) {
		if (node.methods) {
			const match2 = _selectMatcher(node.methods, method, segments);
			if (match2) return match2;
		}
		return node.wildcard?.methods ? _selectMatcher(node.wildcard.methods, method, segments, true) : void 0;
	}
	const segment = segments[index];
	if (node.static) {
		const staticChild = node.static[segment];
		if (staticChild) {
			const match2 = _lookupTree(staticChild, method, segments, index + 1);
			if (match2) return match2;
		}
	}
	if (node.param) {
		const match2 = _lookupTree(node.param, method, segments, index + 1);
		if (match2) return match2;
	}
	if (node.wildcard && node.wildcard.methods) return _selectMatcher(node.wildcard.methods, method, segments);
}
function _selectMatcher(methods, method, segments, optionalOnly) {
	let any = methods[""];
	const match2 = methods[method] || any;
	if (!match2) return;
	if (match2 === any) any = void 0;
	const first = match2[0];
	if (!any && match2.length === 1 && first.paramsRegexp.length === 0) return !optionalOnly || matchesZero(first) ? first : void 0;
	let best;
	let bestWeight = -1;
	let list = match2;
	for (; list; list = list === any ? void 0 : any) for (const m of list) {
		const last = m.paramsMap?.[m.paramsMap.length - 1];
		if (optionalOnly && !matchesZero(m)) continue;
		let weight = m.rank + (last && !last[2] ? last[0] < 0 && last[3] ? 1 : 2 : 0);
		const regexps = m.paramsRegexp;
		for (let i = 0; i < regexps.length; i++) if (regexps[i]) {
			if (!regexps[i].test(segments[i])) {
				weight = -1;
				break;
			}
			weight += 2;
		}
		if (weight > bestWeight) {
			best = m;
			bestWeight = weight;
		}
	}
	return best;
}
var UniversalRouter = class {
	router;
	#middlewares;
	#pipeMiddlewaresInUniversalRoute;
	#handle404;
	constructor(pipeMiddlewaresInUniversalRoute = true, handle404 = false) {
		this.router = createRouter();
		this.#middlewares = [];
		this.#pipeMiddlewaresInUniversalRoute = pipeMiddlewaresInUniversalRoute;
		this.#handle404 = handle404;
	}
	use(middleware) {
		this.#middlewares.push(middleware);
		return this;
	}
	route(handler2) {
		const { path, method } = assertRoute(handler2);
		addRoutes(this.router, method, path, getUniversal(handler2));
		return this;
	}
	applyCatchAll() {
		return this;
	}
	get [universalSymbol]() {
		const noCastPipe = pipe$1.bind({ noCast: true });
		return (request, ctx, runtime) => {
			const router = match(this.router, request);
			if (router) {
				const routerCtx = getUniversalProp(router.data, contextSymbol);
				if (routerCtx) Object.assign(ctx, routerCtx);
				const handler2 = this.#pipeMiddlewaresInUniversalRoute && this.#middlewares.length > 0 ? noCastPipe(...this.#middlewares, router.data) : router.data;
				if (router.params) {
					runtime.params ??= {};
					Object.assign(runtime.params, decodeParams(router.params));
				}
				return handler2(request, ctx, runtime);
			}
			if (this.#pipeMiddlewaresInUniversalRoute && this.#middlewares.length > 0) {
				const unmatched = this.#handle404 ? [...this.#middlewares, notFound] : this.#middlewares;
				return noCastPipe(...unmatched)(request, ctx, runtime);
			}
			if (this.#handle404) return notFound();
		};
	}
};
function notFound() {
	return new Response("NOT FOUND", { status: 404 });
}
function apply(router, middlewares, defer) {
	const { handlers, steps } = split(middlewares);
	for (const handler2 of handlers) router.route(handler2);
	for (const step of steps) router.use(step);
	router.applyCatchAll();
}
function split(middlewares) {
	const ms = ordered(middlewares);
	return {
		handlers: ms.filter(isHandler),
		steps: toSteps(ms.filter((m) => !isHandler(m)), scopeToPath)
	};
}
function scopeToPath(middleware) {
	const umMiddleware = getUniversal(middleware);
	const path = getUniversalProp(middleware, pathSymbol);
	if (!path) return umMiddleware;
	const isMatch2 = createMatcher(path, getUniversalProp(middleware, methodSymbol));
	return (request, ctx, runtime) => isMatch2(request) ? umMiddleware(request, ctx, runtime) : void 0;
}
function createMatcher(path, method) {
	const router = createRouter();
	addRoutes(router, method, path, true);
	return (request) => match(router, request) !== void 0;
}
function addRoutes(router, method, rawPath, data) {
	const path = decodePattern(rawPath);
	for (const m of Array.isArray(method) ? method : [method]) addRoute(router, m, path, data);
}
function match(router, request) {
	const pathname = encodePath(decodePath(url(request).pathname));
	const route2 = findRoute(router, request.method, pathname);
	if (route2 || request.method !== "HEAD") return route2;
	return findRoute(router, "GET", pathname);
}
function pipeRoute(middlewares, { pipeMiddlewaresInUniversalRoute = true, handle404 = false } = {}) {
	const router = new UniversalRouter(pipeMiddlewaresInUniversalRoute, handle404);
	apply(router, middlewares);
	return router[universalSymbol];
}
function assertRoute(middleware) {
	const path = getUniversalProp(middleware, pathSymbol);
	if (!path) {
		const name = getUniversalProp(middleware, nameSymbol);
		throw new TypeError(assertRouteErrorMessage("path", name));
	}
	const method = getUniversalProp(middleware, methodSymbol);
	if (!method) {
		const name = getUniversalProp(middleware, nameSymbol);
		throw new TypeError(assertRouteErrorMessage("method", name));
	}
	return {
		path,
		method
	};
}
function assertRouteErrorMessage(key, name) {
	if (name) return `Route ${name} is defined without a "${key}". See https://universal-middleware.dev/helpers/enhance for details.`;
	return `Unnamed route is defined without a "${key}". See https://universal-middleware.dev/helpers/enhance for details.`;
}
function slice(thing, from, to) {
	if (typeof thing === "string") return sliceArray(thing.split(""), from, to).join("");
	else return sliceArray(thing, from, to);
}
function sliceArray(list, from, to) {
	const listSlice = [];
	let start = from >= 0 ? from : list.length + from;
	assert$1(start >= 0 && start <= list.length);
	let end = to >= 0 ? to : list.length + to;
	assert$1(end >= 0 && end <= list.length);
	while (true) {
		if (start === end) break;
		if (start === list.length) start = 0;
		if (start === end) break;
		const el = list[start];
		assert$1(el !== void 0);
		listSlice.push(el);
		start++;
	}
	return listSlice;
}
function parseUrl(url2, baseServer2) {
	assert$1(isUrl(url2), url2);
	assert$1(baseServer2.startsWith("/"));
	const { hashString: hashOriginal, withoutHash: urlWithoutHash } = extractHash(url2);
	assert$1(hashOriginal === null || hashOriginal.startsWith("#"));
	const hash = hashOriginal === null ? "" : decodeSafe(hashOriginal.slice(1));
	const { searchString: searchOriginal, withoutSearch: urlWithoutHashNorSearch } = extractSearch(urlWithoutHash);
	assert$1(searchOriginal === null || searchOriginal.startsWith("?"));
	let searchString = "";
	if (searchOriginal !== null) searchString = searchOriginal;
	else if (url2.startsWith("#")) {
		const baseURI = getBaseURI();
		searchString = baseURI && extractSearch(baseURI).searchString || "";
	}
	const search = {};
	const searchAll = {};
	Array.from(new URLSearchParams(searchString)).forEach(([key, val]) => {
		search[key] = val;
		searchAll[key] = [...searchAll.hasOwnProperty(key) ? searchAll[key] : [], val];
	});
	let { protocol, origin, pathnameAbsoluteWithBase } = getPathnameAbsoluteWithBase(urlWithoutHashNorSearch, baseServer2);
	const pathnameOriginal = urlWithoutHashNorSearch.slice((origin || "").length);
	assertUrlComponents(url2, origin, pathnameOriginal, searchOriginal, hashOriginal);
	let { pathname, isBaseMissing } = removeBaseServer$1(pathnameAbsoluteWithBase, baseServer2);
	const href = createUrlFromComponents(origin, pathname, searchOriginal, hashOriginal);
	const { hostname, port } = parseHost(!origin ? null : origin.slice(protocol.length), url2);
	pathname = decodePathname(pathname);
	assert$1(pathname.startsWith("/"));
	return {
		href,
		protocol,
		hostname,
		port,
		origin,
		pathname,
		pathnameOriginal,
		isBaseMissing,
		search,
		searchAll,
		searchOriginal,
		hash,
		hashOriginal
	};
}
function extractHash(url2) {
	const [withoutHash, ...parts] = url2.split("#");
	return {
		hashString: ["", ...parts].join("#") || null,
		withoutHash
	};
}
function extractSearch(url2) {
	const [withoutSearch, ...parts] = url2.split("?");
	return {
		searchString: ["", ...parts].join("?") || null,
		withoutSearch
	};
}
function decodeSafe(urlComponent) {
	try {
		return decodeURIComponent(urlComponent);
	} catch {}
	try {
		return decodeURI(urlComponent);
	} catch {}
	return urlComponent;
}
function decodePathname(urlPathname) {
	urlPathname = urlPathname.replace(/\s+$/, "");
	urlPathname = urlPathname.split("/").map((dir) => decodeSafe(dir).split("/").join("%2F")).join("/");
	return urlPathname;
}
function getPathnameAbsoluteWithBase(url2, baseServer2) {
	assert$1(!url2.includes("?") && !url2.includes("#"));
	{
		const { protocol, origin, pathname } = parseOrigin(url2);
		if (origin) return {
			protocol,
			origin,
			pathnameAbsoluteWithBase: pathname
		};
		assert$1(pathname === url2);
	}
	if (url2.startsWith("/")) return {
		protocol: null,
		origin: null,
		pathnameAbsoluteWithBase: url2
	};
	else {
		const baseURI = getBaseURI();
		let base;
		if (baseURI) base = parseOrigin(baseURI.split("?")[0].split("#")[0]).pathname;
		else base = baseServer2;
		return {
			protocol: null,
			origin: null,
			pathnameAbsoluteWithBase: resolveUrlPathnameRelative(url2, base)
		};
	}
}
function getBaseURI() {
	return typeof window !== "undefined" ? window?.document?.baseURI : void 0;
}
function parseOrigin(url2) {
	if (!isUrlWithWebProtocol(url2)) return {
		pathname: url2,
		origin: null,
		protocol: null
	};
	else {
		const { protocol, uriWithoutProtocol } = parseProtocol(url2);
		assert$1(protocol);
		const [host, ...rest] = uriWithoutProtocol.split("/");
		const origin = protocol + host;
		return {
			pathname: "/" + rest.join("/"),
			origin,
			protocol
		};
	}
}
function parseHost(host, url2) {
	const ret = {
		hostname: null,
		port: null
	};
	if (!host) return ret;
	const parts = host.split(":");
	if (parts.length > 1) {
		const port = parseInt(parts.pop(), 10);
		assert$1(port || port === 0, url2);
		ret.port = port;
	}
	ret.hostname = parts.join(":");
	return ret;
}
function parseProtocol(uri) {
	const SEP = ":";
	const [before, ...after] = uri.split(SEP);
	if (after.length === 0 || !/^[a-z][a-z0-9\+\-]*$/i.test(before)) return {
		protocol: null,
		uriWithoutProtocol: uri
	};
	let protocol = before + SEP;
	let uriWithoutProtocol = after.join(SEP);
	const SEP2 = "//";
	if (uriWithoutProtocol.startsWith(SEP2)) {
		protocol = protocol + SEP2;
		uriWithoutProtocol = uriWithoutProtocol.slice(2);
	}
	return {
		protocol,
		uriWithoutProtocol
	};
}
function isWebUrlProtocol(protocol) {
	if (["ipfs://", "ipns://"].includes(protocol)) return false;
	return protocol.endsWith("://");
}
function resolveUrlPathnameRelative(pathnameRelative, base) {
	const stack = base.split("/");
	const parts = pathnameRelative.split("/");
	let baseRestoreTrailingSlash = base.endsWith("/");
	if (pathnameRelative.startsWith(".")) stack.pop();
	for (const i in parts) {
		const p2 = parts[i];
		if (p2 == "" && i === "0") continue;
		if (p2 == ".") continue;
		if (p2 == "..") stack.pop();
		else {
			baseRestoreTrailingSlash = false;
			stack.push(p2);
		}
	}
	let pathnameAbsolute = stack.join("/");
	if (baseRestoreTrailingSlash && !pathnameAbsolute.endsWith("/")) pathnameAbsolute += "/";
	if (!pathnameAbsolute.startsWith("/")) pathnameAbsolute = "/" + pathnameAbsolute;
	return pathnameAbsolute;
}
function removeBaseServer$1(pathnameAbsoluteWithBase, baseServer2) {
	assert$1(pathnameAbsoluteWithBase.startsWith("/"));
	assert$1(isBaseServer(baseServer2));
	let urlPathname = pathnameAbsoluteWithBase;
	assert$1(urlPathname.startsWith("/"));
	assert$1(baseServer2.startsWith("/"));
	if (baseServer2 === "/") return {
		pathname: pathnameAbsoluteWithBase,
		isBaseMissing: false
	};
	let baseServerNormalized = baseServer2;
	if (baseServer2.endsWith("/") && urlPathname === slice(baseServer2, 0, -1)) {
		baseServerNormalized = slice(baseServer2, 0, -1);
		assert$1(urlPathname === baseServerNormalized);
	}
	if (!urlPathname.startsWith(baseServerNormalized)) return {
		pathname: pathnameAbsoluteWithBase,
		isBaseMissing: true
	};
	assert$1(urlPathname.startsWith("/") || urlPathname.startsWith("http"));
	assert$1(urlPathname.startsWith(baseServerNormalized));
	urlPathname = urlPathname.slice(baseServerNormalized.length);
	if (!urlPathname.startsWith("/")) urlPathname = "/" + urlPathname;
	assert$1(urlPathname.startsWith("/"));
	return {
		pathname: urlPathname,
		isBaseMissing: false
	};
}
function isBaseServer(baseServer2) {
	return baseServer2.startsWith("/");
}
function assertUrlComponents(url2, origin, pathnameOriginal, searchOriginal, hashOriginal) {
	assert$1(url2 === createUrlFromComponents(origin, pathnameOriginal, searchOriginal, hashOriginal));
}
function createUrlFromComponents(origin, pathname, search, hash) {
	return `${origin || ""}${pathname}${search || ""}${hash || ""}`;
}
function isUrl(url2) {
	return isUrlAbsolute(url2) || isUrlRelative(url2);
}
function isUrlRedirectTarget(url2) {
	return isUrlAbsolute(url2) || isUri(url2);
}
function isUrlAbsolute(url2) {
	return isUrlPathAbsolute(url2) || isUrlWithWebProtocol(url2);
}
function isUrlPathAbsolute(url2) {
	return url2.startsWith("/");
}
function isUrlRelative(url2) {
	return [
		".",
		"?",
		"#"
	].some((c) => url2.startsWith(c)) || url2 === "";
}
function isUrlWithWebProtocol(url2) {
	const { protocol } = parseProtocol(url2);
	return !!protocol && isWebUrlProtocol(protocol);
}
function isUri(uri) {
	const { protocol } = parseProtocol(uri);
	return !!protocol && !isWebUrlProtocol(protocol);
}
function assertUsageUrlAbsolute(url2, errPrefix) {
	assertUsage$1(isUrlAbsolute(url2), getErrMsg$1(url2, errPrefix, true));
}
function assertUsageUrlPathAbsolute(url2, errPrefix) {
	assertUsage$1(isUrlPathAbsolute(url2), getErrMsg$1(url2, errPrefix));
}
function assertUsageUrlRedirectTarget(url2, errPrefix, isUnresolved) {
	const errMsg = getErrMsg$1(url2, errPrefix, true, isUnresolved);
	assertUsage$1(isUrlRedirectTarget(url2) || url2 === "*", errMsg);
}
function getErrMsg$1(url2, errPrefix, allowProtocol, allowUri) {
	let errMsg = `${errPrefix} is ${pc.string(url2)} but it should start with ${pc.string("/")}`;
	if (allowProtocol) errMsg += ` or a protocol (e.g. ${pc.string("http://")})`;
	if (allowUri) errMsg += `, or be ${pc.string("*")}`;
	return errMsg;
}
assertIsNotBrowser();
const contentTypes = new Map(Object.entries({
	atom: "application/atom+xml;charset=utf-8",
	rss: "application/rss+xml;charset=utf-8",
	xml: "application/xml;charset=utf-8",
	json: "application/json",
	jsonld: "application/ld+json",
	webmanifest: "application/manifest+json",
	txt: "text/plain;charset=utf-8",
	md: "text/markdown;charset=utf-8",
	csv: "text/csv;charset=utf-8",
	ics: "text/calendar;charset=utf-8",
	html: "text/html;charset=utf-8",
	htm: "text/html;charset=utf-8",
	css: "text/css;charset=utf-8",
	js: "text/javascript;charset=utf-8",
	mjs: "text/javascript;charset=utf-8",
	svg: "image/svg+xml",
	png: "image/png",
	jpg: "image/jpeg",
	jpeg: "image/jpeg",
	gif: "image/gif",
	webp: "image/webp",
	avif: "image/avif",
	ico: "image/x-icon",
	pdf: "application/pdf"
}));
function getContentTypeFromUrl(url2) {
	const { pathname } = parseUrl(url2, "/");
	const fileName = pathname.split("/").filter(Boolean).pop() ?? "";
	const i = fileName.lastIndexOf(".");
	const fileExtension = i > 0 ? fileName.slice(i + 1).toLowerCase() : null;
	return fileExtension && contentTypes.get(fileExtension) || null;
}
assertIsNotBrowser();
function prependBase(url2, baseServer2) {
	if (baseServer2.startsWith("http")) {
		const baseAssetsNormalized = normalizeBaseAssets(baseServer2);
		assert$1(!baseAssetsNormalized.endsWith("/"));
		assert$1(url2.startsWith("/"));
		return `${baseAssetsNormalized}${url2}`;
	}
	assert$1(isBaseServer(baseServer2));
	const baseServerNormalized = normalizeBaseServer(baseServer2);
	if (baseServerNormalized === "/") return url2;
	assert$1(!baseServerNormalized.endsWith("/"));
	assert$1(url2.startsWith("/"));
	return `${baseServerNormalized}${url2}`;
}
function removeBaseServer(url2, baseServer2) {
	const { isBaseMissing, origin, pathname, pathnameOriginal, searchOriginal, hashOriginal } = parseUrl(url2, baseServer2);
	assert$1(!isBaseMissing);
	assertUrlComponents(url2, origin, pathnameOriginal, searchOriginal, hashOriginal);
	return createUrlFromComponents(origin, pathname, searchOriginal, hashOriginal);
}
function normalizeBaseAssets(baseAssets) {
	let baseAssetsNormalized = baseAssets;
	if (baseAssetsNormalized.endsWith("/")) baseAssetsNormalized = slice(baseAssetsNormalized, 0, -1);
	assert$1(!baseAssetsNormalized.endsWith("/"));
	return baseAssetsNormalized;
}
function normalizeBaseServer(baseServer2) {
	let baseServerNormalized = baseServer2;
	if (baseServerNormalized.endsWith("/") && baseServerNormalized !== "/") baseServerNormalized = slice(baseServerNormalized, 0, -1);
	assert$1(!baseServerNormalized.endsWith("/") || baseServerNormalized === "/");
	return baseServerNormalized;
}
function isBaseAssets(base) {
	return base.startsWith("/") || base.startsWith("http://") || base.startsWith("https://");
}
function normalizeUrlPathname(urlOriginal, trailingSlash, baseServer2) {
	const urlNormalized = modifyUrlPath(urlOriginal, (urlPathname) => {
		assert$1(urlPathname.startsWith("/"));
		let urlPathnameNormalized = normalize$1(urlPathname);
		if (urlPathnameNormalized === "/") return urlPathnameNormalized;
		if (getContentTypeFromUrl(urlPathnameNormalized)) trailingSlash = false;
		if (baseServer2.endsWith("/") && baseServer2 !== "/" && normalize$1(baseServer2) === urlPathnameNormalized) trailingSlash = true;
		assert$1(!urlPathnameNormalized.endsWith("/"));
		if (trailingSlash) urlPathnameNormalized = urlPathnameNormalized + "/";
		return urlPathnameNormalized;
	});
	if (urlNormalized === urlOriginal) return null;
	return urlNormalized;
}
function normalize$1(urlPathname) {
	assert$1(urlPathname.startsWith("/"));
	return "/" + urlPathname.split("/").filter(Boolean).join("/");
}
function modifyUrlPath(url2, modifier) {
	const { origin, pathnameOriginal, searchOriginal, hashOriginal } = parseUrl(url2, "/");
	const pathNew = modifier(pathnameOriginal);
	if (pathNew === null || pathNew === pathnameOriginal) return url2;
	const pathNewParsed = parseUrl(pathNew, "/");
	assert$1(pathNewParsed.origin === null);
	const searchNew = pathNewParsed.searchOriginal && searchOriginal ? `${pathNewParsed.searchOriginal}&${searchOriginal.slice(1)}` : pathNewParsed.searchOriginal ?? searchOriginal;
	const hashNew = pathNewParsed.hashOriginal ?? hashOriginal;
	assertUrlComponents(url2, origin, pathnameOriginal, searchOriginal, hashOriginal);
	return createUrlFromComponents(origin, pathNewParsed.pathnameOriginal, searchNew, hashNew);
}
function removeUrlOrigin(url2) {
	const { origin, pathnameOriginal, searchOriginal, hashOriginal } = parseUrl(url2, "/");
	return {
		urlModified: createUrlFromComponents(null, pathnameOriginal, searchOriginal, hashOriginal),
		origin
	};
}
function setUrlOrigin(url2, origin) {
	const { origin: originCurrent, pathnameOriginal, searchOriginal, hashOriginal } = parseUrl(url2, "/");
	if (origin === originCurrent) return false;
	assert$1(origin === null || origin.startsWith("http"));
	return createUrlFromComponents(origin, pathnameOriginal, searchOriginal, hashOriginal);
}
function getUrlPretty(url2) {
	const { urlModified } = removeUrlOrigin(url2);
	return urlModified;
}
const baseServer = "/";
const pageContextJsonFileExtension = ".pageContext.json";
const pageContextJsonFileExtension_server = `.server${pageContextJsonFileExtension}`;
function modifyUrlSameOrigin(url2, modify) {
	const urlParsed = parseUrl(url2, "/");
	const pathname = modify.pathname ?? urlParsed.pathnameOriginal;
	assertUsageUrlPathAbsolute(pathname, "modify.pathname");
	let search = modify.search === null ? "" : !modify.search ? urlParsed.searchOriginal : resolveSearch(urlParsed, modify.search);
	if (search === "?") search = "";
	let hash;
	if (modify.hash === null) hash = "";
	else if (modify.hash === void 0) hash = urlParsed.hashOriginal ?? "";
	else {
		hash = modify.hash;
		if (!hash.startsWith("#")) hash = "#" + hash;
	}
	return createUrlFromComponents(urlParsed.origin, pathname, search, hash);
}
function resolveSearch(urlParsed, modifySearch) {
	let searchParams;
	if (modifySearch instanceof URLSearchParams) searchParams = modifySearch;
	else {
		searchParams = new URLSearchParams(urlParsed.searchOriginal ?? "");
		Object.entries(modifySearch).forEach(([key, val]) => {
			if (val === null) searchParams.delete(key);
			else if (val !== void 0) searchParams.set(key, val);
		});
	}
	return "?" + searchParams.toString();
}
function isArrayOfStrings(val) {
	return isArray(val) && val.every((v) => typeof v === "string");
}
function isObjectOfStrings(val) {
	return isObject$1(val) && Object.values(val).every((v) => typeof v === "string");
}
function hasProp(obj, prop, type) {
	if (!isObject$1(obj)) return false;
	if (!(prop in obj)) return type === "undefined";
	if (type === void 0) return true;
	const propValue = obj[prop];
	if (type === "undefined") return propValue === void 0;
	if (type === "array") return isArray(propValue);
	if (type === "object") return isObject$1(propValue);
	if (type === "string[]") return isArrayOfStrings(propValue);
	if (type === "string{}") return isObjectOfStrings(propValue);
	if (type === "function") return isCallable$1(propValue);
	if (isArray(type)) return typeof propValue === "string" && type.includes(propValue);
	if (type === "null") return propValue === null;
	if (type === "true") return propValue === true;
	if (type === "false") return propValue === false;
	return typeof propValue === type;
}
const pageContextJsonUrls = [`/index${pageContextJsonFileExtension_server}`, `/index${pageContextJsonFileExtension}`];
function handlePageContextRequestUrl(url2) {
	const urlParsed = parseUrl(url2, baseServer);
	if (!isMatch(urlParsed)) return {
		isPageContextJsonRequest: false,
		urlWithoutPageContextRequestSuffix: url2
	};
	else {
		const { urlWithoutPageContextRequestSuffix, searchVikeArgs } = processUrl(urlParsed, url2);
		const { errorPageInfo } = parseSearchVikeArgs(searchVikeArgs);
		return {
			isPageContextJsonRequest: errorPageInfo === null ? true : { errorPageInfo },
			urlWithoutPageContextRequestSuffix
		};
	}
}
function isMatch(urlParsed) {
	const { pathnameOriginal, pathname } = urlParsed;
	assert$1(!!getMatch(pathname) === !!getMatch(pathnameOriginal));
	return !!getMatch(pathname);
}
function getMatch(pathname) {
	return pageContextJsonUrls.find((fileExtensionUrl) => pathname.endsWith(fileExtensionUrl));
}
function processUrl(urlParsed, url2) {
	const { pathnameOriginal, search } = urlParsed;
	assert$1(true);
	const fileUrl = getMatch(pathnameOriginal);
	assert$1(fileUrl, { url: url2 });
	let pathnameModified = slice(pathnameOriginal, 0, -1 * fileUrl.length);
	if (pathnameModified === "") pathnameModified = "/";
	const searchVikeArgs = search?._vike;
	return {
		searchVikeArgs,
		urlWithoutPageContextRequestSuffix: modifyUrlSameOrigin(url2, {
			pathname: pathnameModified,
			search: { _vike: searchVikeArgs ? null : void 0 }
		})
	};
}
function parseSearchVikeArgs(searchVikeArgs) {
	const args = {
		previousUrl: null,
		errorPageInfo: null
	};
	if (searchVikeArgs) {
		const parsed = JSON.parse(searchVikeArgs);
		assert$1(isObject$1(parsed));
		if ("previousUrl" in parsed) {
			assert$1(hasProp(parsed, "previousUrl", "string"));
			args.previousUrl = parsed.previousUrl;
		}
		if ("errorPageInfo" in parsed) {
			assert$1(isObject$1(parsed.errorPageInfo));
			const { abortStatusCode, abortReason } = parsed.errorPageInfo;
			assert$1(abortStatusCode === void 0 || typeof abortStatusCode === "number");
			args.errorPageInfo = {
				abortReason,
				abortStatusCode
			};
		}
	}
	return args;
}
function getErrorPageId(pageFilesAll, pageConfigs) {
	if (pageConfigs.length > 0) {
		const errorPageConfigs = pageConfigs.filter((p2) => p2.isErrorPage);
		if (errorPageConfigs.length === 0) return null;
		assertUsage$1(errorPageConfigs.length === 1, "Only one error page can be defined");
		return errorPageConfigs[0].pageId;
	}
	const errorPageIds = unique(pageFilesAll.map(({ pageId }) => pageId).filter((pageId) => isErrorPageId(pageId)));
	assertUsage$1(errorPageIds.length <= 1, `Only one _error.page.js is allowed, but found several: ${errorPageIds.join(" ")}`);
	if (errorPageIds.length > 0) {
		const errorPageId = errorPageIds[0];
		assert$1(errorPageId);
		return errorPageId;
	}
	return null;
}
function isErrorPageId(pageId, _isV1Design) {
	assert$1(!pageId.includes("\\"));
	return pageId.includes("/_error");
}
function isErrorPage(pageId, pageConfigs) {
	if (pageConfigs.length > 0) {
		const pageConfig = pageConfigs.find((p2) => p2.pageId === pageId);
		assert$1(pageConfig);
		return !!pageConfig.isErrorPage;
	} else return isErrorPageId(pageId);
}
function escapeHtml(unsafeString) {
	return unsafeString.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");
}
function isPromise(val) {
	return typeof val === "object" && val !== null && "then" in val && isCallable$1(val.then);
}
function isHtml(str) {
	return /(<\/[^<]+>)|(<[^<]+\/>)/.test(str);
}
function assertPageContextProvidedByUser(pageContextProvidedByUser, { hookName, hookFilePath }) {
	if (pageContextProvidedByUser === void 0 || pageContextProvidedByUser === null) return;
	assert$1(!hookName.endsWith(")"));
	const errPrefix = `The ${pc.cyan("pageContext")} object provided by the ${hookName}() hook defined by ${hookFilePath}`;
	assertUsage$1(isObject$1(pageContextProvidedByUser), `${errPrefix} should be an object (but it's ${pc.cyan(`typeof pageContext === ${JSON.stringify(typeof pageContextProvidedByUser)}`)} instead)`);
	assertUsage$1(!("isPageContext" in pageContextProvidedByUser), `${errPrefix} shouldn't be the whole ${pc.cyan("pageContext")} object, see https://vike.dev/pageContext-manipulation#do-not-return-entire-pagecontext`);
	assertWarning(!("pageId" in pageContextProvidedByUser), `${errPrefix} sets ${pc.cyan("pageContext.pageId")} which means that Vike's routing is overridden. This is an experimental feature: make sure to contact a vike maintainer before using this.`, { onlyOnce: true });
	assertUsage$1(!("is404" in pageContextProvidedByUser), `${errPrefix} sets ${pc.cyan("pageContext.is404")} which is forbidden, use ${pc.cyan("throw render()")} instead, see https://vike.dev/render`);
}
function injectHtmlTags(htmlString, htmlTags, position) {
	const htmlFragment = joinHtmlTags(htmlTags.filter((h) => h.position === position));
	if (htmlFragment) htmlString = injectHtmlFragment(position, htmlFragment, htmlString);
	return htmlString;
}
function injectHtmlTagsUsingStream(htmlTags, streamFromReactStreamingPackage) {
	const htmlFragment = joinHtmlTags(htmlTags.filter((h) => h.position === "HTML_STREAM"));
	if (htmlFragment) {
		assert$1(!streamFromReactStreamingPackage.hasStreamEnded());
		streamFromReactStreamingPackage.injectToStream(htmlFragment, { flush: true });
	}
}
function joinHtmlTags(htmlTags) {
	return htmlTags.map((h) => resolveHtmlTag(h.htmlTag)).join("");
}
function injectHtmlFragment(position, htmlFragment, htmlString) {
	if (position === "HTML_BEGIN") {
		{
			const res = injectAtPlaceholder(htmlFragment, htmlString, true);
			if (res) return res;
		}
		assert$1(tagOpeningExists("head", htmlString));
		htmlString = injectAtOpeningTag("head", htmlString, htmlFragment);
		return htmlString;
	}
	if (position === "HTML_END") {
		{
			const res = injectAtPlaceholder(htmlFragment, htmlString, false);
			if (res) return res;
		}
		if (tagClosingExists("body", htmlString)) return injectAtClosingTag("body", htmlString, htmlFragment);
		if (tagClosingExists("html", htmlString)) return injectAtClosingTag("html", htmlString, htmlFragment);
		return htmlString + "\n" + htmlFragment;
	}
	assert$1(false);
}
function resolveHtmlTag(htmlTag) {
	return typeof htmlTag !== "string" ? htmlTag() : htmlTag;
}
function injectAtOpeningTag(tag, htmlString, htmlFragment) {
	const openingTag = getTagOpening(tag);
	const matches = htmlString.match(openingTag);
	assert$1(matches && matches.length >= 1);
	const tagInstance = matches[0];
	assert$1(tagInstance);
	const htmlParts = htmlString.split(tagInstance);
	assert$1(htmlParts.length >= 2);
	const before = slice(htmlParts, 0, 1)[0] + tagInstance;
	const after = slice(htmlParts, 1, 0).join(tagInstance);
	htmlFragment = injectBreakLines(htmlFragment, before, after);
	return before + htmlFragment + after;
}
function injectAtClosingTag(tag, htmlString, htmlFragment) {
	const tagClosing = getTagClosing(tag);
	const matches = htmlString.match(tagClosing);
	assert$1(matches && matches.length >= 1);
	const tagInstance = matches[0];
	assert$1(tagInstance);
	const htmlParts = htmlString.split(tagInstance);
	assert$1(htmlParts.length >= 2);
	const before = slice(htmlParts, 0, -1).join(tagInstance);
	const after = tagInstance + slice(htmlParts, -1, 0);
	htmlFragment = injectBreakLines(htmlFragment, before, after);
	return before + htmlFragment + after;
}
function injectBreakLines(htmlFragment, before, after) {
	assert$1(htmlFragment.trim() === htmlFragment);
	const currentLineBefore = before.split("\n").slice(-1)[0];
	let paddingParent = currentLineBefore.match(/\s*$/)[0];
	let isBlankLine = !!paddingParent;
	if (!paddingParent) paddingParent = currentLineBefore.match(/^\s*/)[0];
	if (!paddingParent) return htmlFragment;
	const whitespaceExtra = paddingParent ? "  " : "";
	const padding = `
${`${paddingParent}${whitespaceExtra}`}`;
	htmlFragment = htmlFragment.replace(/<(script|style|textarea|title)\b[^>]*>[\s\S]*?<\/\1>|<[^\/][^>]*>/gi, (match2) => `${padding}${match2}`);
	if (isBlankLine) {
		assert$1(htmlFragment.startsWith(padding), { htmlFragment });
		htmlFragment = whitespaceExtra + htmlFragment.slice(padding.length);
	}
	if (after.split("\n")[0].trim().length > 0) htmlFragment += "\n" + paddingParent;
	return htmlFragment;
}
function createHtmlHeadIfMissing(htmlString) {
	const assertion = () => assert$1(tagOpeningExists("head", htmlString) && tagClosingExists("head", htmlString));
	if (tagOpeningExists("head", htmlString) && tagClosingExists("head", htmlString)) {
		assertion();
		return htmlString;
	}
	const htmlFragment = "<head></head>";
	if (tagOpeningExists("html", htmlString)) {
		htmlString = injectAtOpeningTag("html", htmlString, htmlFragment);
		assertion();
		return htmlString;
	}
	if (tagOpeningExists("!doctype", htmlString)) {
		htmlString = injectAtOpeningTag("!doctype", htmlString, htmlFragment);
		assertion();
		return htmlString;
	}
	htmlString = "<head></head>\n" + htmlString;
	assertion();
	return htmlString;
}
function tagOpeningExists(tag, htmlString) {
	return getTagOpening(tag).test(htmlString);
}
function tagClosingExists(tag, htmlString) {
	return getTagClosing(tag).test(htmlString);
}
function getTagOpening(tag) {
	return new RegExp(`<${tag}(>| [^>]*>)`, "i");
}
function getTagClosing(tag) {
	return new RegExp(`</${tag}>`, "i");
}
function injectAtPlaceholder(htmlFragment, htmlString, isFirst) {
	const placeholder = isFirst ? "__VITE_PLUGIN_SSR__ASSETS_FIRST__" : "__VITE_PLUGIN__SSR_ASSETS_LAST__";
	const parts = htmlString.split(placeholder);
	if (parts.length === 1) return null;
	assertUsage$1(parts.length === 2, "You're inserting assets twice into your HTML", { showStackTrace: true });
	return [
		parts[0],
		htmlFragment,
		parts[1]
	].join("");
}
assertIsNotBrowser();
function freezePartial(obj, allowList) {
	Object.entries(obj).forEach(([key, val]) => {
		Object.defineProperty(obj, key, {
			get() {
				return val;
			},
			set(newVal) {
				if (key in allowList) {
					if (allowList[key](newVal)) {
						val = newVal;
						return;
					} else throw new Error(`Setting wrong value ${pc.cyan(JSON.stringify(newVal))} for property ${pc.cyan(key)}`);
				}
				throw new Error(`You aren't allowed to mutate property ${pc.cyan(key)}`);
			},
			configurable: false,
			enumerable: true
		});
	});
	Object.preventExtensions(obj);
}
const types$1 = [
	ts({
		is: (val) => val === void 0,
		match: (str) => str === "!undefined",
		serialize: () => "!undefined",
		deserialize: () => void 0
	}),
	ts({
		is: (val) => val === 1e400,
		match: (str) => str === "!Infinity",
		serialize: () => "!Infinity",
		deserialize: () => 1e400
	}),
	ts({
		is: (val) => val === -1e400,
		match: (str) => str === "!-Infinity",
		serialize: () => "!-Infinity",
		deserialize: () => -1e400
	}),
	ts({
		is: (val) => typeof val === "number" && isNaN(val),
		match: (str) => str === "!NaN",
		serialize: () => "!NaN",
		deserialize: () => NaN
	}),
	ts({
		is: (val) => val instanceof Date,
		match: (str) => str.startsWith("!Date:"),
		serialize: (val) => "!Date:" + val.toISOString(),
		deserialize: (str) => new Date(str.slice(6))
	}),
	ts({
		is: (val) => typeof val === "bigint",
		match: (str) => str.startsWith("!BigInt:"),
		serialize: (val) => "!BigInt:" + val.toString(),
		deserialize: (str) => {
			if (typeof BigInt === "undefined") throw new Error("Your JavaScript environement does not support BigInt. Consider adding a polyfill.");
			return BigInt(str.slice(8));
		}
	}),
	ts({
		is: (val) => val instanceof RegExp,
		match: (str) => str.startsWith("!RegExp:"),
		serialize: (val) => "!RegExp:" + val.toString(),
		deserialize: (str) => {
			str = str.slice(8);
			const args = str.match(/\/(.*)\/(.*)?/);
			const pattern = args[1];
			const flags2 = args[2];
			return new RegExp(pattern, flags2);
		}
	}),
	ts({
		is: (val) => val instanceof Map,
		match: (str) => str.startsWith("!Map:"),
		serialize: (val, serializer) => "!Map:" + serializer(Array.from(val.entries())),
		deserialize: (str, parser) => new Map(parser(str.slice(5)))
	}),
	ts({
		is: (val) => val instanceof Set,
		match: (str) => str.startsWith("!Set:"),
		serialize: (val, serializer) => "!Set:" + serializer(Array.from(val.values())),
		deserialize: (str, parser) => new Set(parser(str.slice(5)))
	}),
	ts({
		is: (val) => val instanceof Uint8Array,
		match: (str) => str.startsWith("!Uint8Array:"),
		serialize: (val) => "!Uint8Array:" + toBase64(val),
		deserialize: (str) => fromBase64(str.slice(12))
	}),
	ts({
		is: (val) => typeof val === "string" && val.startsWith("!"),
		match: (str) => str.startsWith("!"),
		serialize: (val) => "!" + val,
		deserialize: (str) => str.slice(1)
	})
];
function ts(t) {
	return t;
}
function toBase64(bytes) {
	const { toBase64: toBase642 } = Uint8Array.prototype;
	if (toBase642) return toBase642.call(bytes, {
		alphabet: "base64url",
		omitPadding: true
	});
	let binary = "";
	for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
	return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
function fromBase64(str) {
	const { fromBase64: fromBase642 } = Uint8Array;
	if (fromBase642) return fromBase642(str, { alphabet: "base64url" });
	const binary = atob(str.replaceAll("-", "+").replaceAll("_", "/") + "===".slice(0, (4 - str.length % 4) % 4));
	const bytes = new Uint8Array(binary.length);
	for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
	return bytes;
}
function isReactElement(value) {
	return typeof value === "object" && value !== null && String(value["$$typeof"]) === "Symbol(react.element)";
}
function isCallable(thing) {
	return thing instanceof Function || typeof thing === "function";
}
function isObject(value) {
	if (typeof value !== "object" || value === null) return false;
	if (Array.isArray(value)) return false;
	return true;
}
function addPathToReplacer(replacer) {
	const pathMap = /* @__PURE__ */ new WeakMap();
	return replacerForJsonStringify;
	function replacerForJsonStringify(key, valueAfterNativeJsonStringify) {
		const path = [...pathMap.get(this) ?? []];
		if (key !== "") {
			const pathEntry = !Array.isArray(this) ? key : parseInt(key, 10);
			path.push(pathEntry);
		}
		if (isIterable(valueAfterNativeJsonStringify)) pathMap.set(valueAfterNativeJsonStringify, path);
		return replacer.call(this, key, valueAfterNativeJsonStringify, path);
	}
}
function isIterable(value) {
	return value === Object(value);
}
function stringify(value, { forbidReactElements, space, valueName, sortObjectKeys, replacer: replacerUserProvided, htmlScriptSafe = true } = {}) {
	const serializer = (val) => JSON.stringify(val, addPathToReplacer(replacer), space);
	let serialized = serializer(value);
	if (htmlScriptSafe) {
		if (htmlScriptSafe === true || htmlScriptSafe.escapeScripts !== false) serialized = serialized.replaceAll("<", "\\u003c");
		if (htmlScriptSafe === true || htmlScriptSafe.escapeURLs !== false) serialized = serialized.replaceAll("/", "\\/");
	}
	return serialized;
	function replacer(key, _valueAfterNativeJsonStringify, path) {
		const valueOriginal = this[key];
		let value2 = valueOriginal;
		{
			const ret = replacerUserProvided?.call(this, key, valueOriginal, serializer);
			if (ret) {
				value2 = ret.replacement;
				if (ret.resolved !== false) return value2;
			}
		}
		if (forbidReactElements && isReactElement(value2)) throw genErr({
			value: value2,
			valueType: "React element",
			path,
			rootValueName: valueName
		});
		if (isCallable(value2)) {
			const functionName = value2.name;
			throw genErr({
				value: value2,
				valueType: "function",
				path,
				rootValueName: valueName,
				problematicValueName: path.length === 0 ? functionName : void 0
			});
		}
		for (const { is, serialize } of types$1.slice().reverse()) if (is(value2)) return serialize(value2, serializer);
		if (sortObjectKeys && isObject(value2)) {
			const copy = {};
			Object.keys(value2).sort().forEach((key2) => {
				copy[key2] = value2[key2];
			});
			value2 = copy;
		}
		return value2;
	}
}
function genErr({ value, valueType, path, rootValueName, problematicValueName }) {
	const subjectName = getSubjectName({
		path,
		rootValueName,
		problematicValueName
	});
	const messageCore = `cannot serialize ${subjectName} because it's a ${valueType}`;
	const err = /* @__PURE__ */ new Error(`[@brillout/json-serializer](https://github.com/brillout/json-serializer) ${messageCore}.`);
	const pathString = getPathString(path, true);
	Object.assign(err, {
		[stamp$2]: true,
		messageCore,
		value,
		path,
		pathString,
		subjectName
	});
	return err;
}
const stamp$2 = "_isJsonSerializerError";
function isJsonSerializerError(thing) {
	return isObject(thing) && thing[stamp$2] === true;
}
function getSubjectName({ path, rootValueName, problematicValueName }) {
	const pathString = getPathString(path, !rootValueName);
	let subjectName;
	if (!pathString) subjectName = rootValueName || problematicValueName || "value";
	else {
		if (problematicValueName) subjectName = problematicValueName + " at ";
		else subjectName = "";
		subjectName = subjectName + (rootValueName || "") + pathString;
	}
	return subjectName;
}
function getPathString(path, canBeFirstKey) {
	return path.map((key, i) => {
		if (typeof key === "number") return `[${key}]`;
		if (i === 0 && canBeFirstKey && isKeyDotNotationCompatible$1(key)) return key;
		return getPropAccessNotation$1(key);
	}).join("");
}
function getPropAccessNotation$1(key) {
	return typeof key === "string" && isKeyDotNotationCompatible$1(key) ? `.${key}` : `[${JSON.stringify(key)}]`;
}
function isKeyDotNotationCompatible$1(key) {
	return /^[a-z0-9\$_]+$/i.test(key);
}
function getPropAccessNotation(key) {
	return typeof key === "string" && isKeyDotNotationCompatible(key) ? `.${key}` : `[${JSON.stringify(key)}]`;
}
function isKeyDotNotationCompatible(key) {
	return /^[a-z0-9\$_]+$/i.test(key);
}
const NOT_SERIALIZABLE = "__VIKE__NOT_SERIALIZABLE__";
const pageContextInitIsPassedToClient = "_pageContextInitIsPassedToClient";
function getPropVal(obj, prop) {
	const keys = getPropKeys(prop);
	let value = obj;
	for (const key of keys) if (isObject$1(value) && key in value) value = value[key];
	else return null;
	return { value };
}
function setPropVal(obj, prop, val) {
	const keys = getPropKeys(prop);
	let currentObj = obj;
	for (let i = 0; i <= keys.length - 2; i++) {
		const key = keys[i];
		if (!(key in currentObj)) currentObj[key] = {};
		if (!isObject$1(currentObj[key])) return;
		currentObj = currentObj[key];
	}
	const finalKey = keys[keys.length - 1];
	currentObj[finalKey] = val;
}
function getPropKeys(prop) {
	return prop.split(/(?<!\\)\./).map((key) => key.replace(/\\\./g, "."));
}
const markers = {
	readableStream: "!VikeStream:",
	promise: "!VikePromise:",
	asyncIterable: "!VikeAsyncIterable:"
};
function serializeLine(line, replacer) {
	const lineStr = "v" in line ? `{"s":${line.s},"v":${stringify(line.v, {
		forbidReactElements: true,
		valueName: "a streamed pageContext value",
		replacer,
		htmlScriptSafe: {
			escapeScripts: true,
			escapeURLs: false
		}
	})}}` : JSON.stringify(line);
	assert$1(!lineStr.includes("\n"));
	return lineStr;
}
function chunkToLine(result) {
	if (result.done) return {
		line: { end: true },
		isLast: true
	};
	return {
		line: encodeChunk(result.value),
		isLast: false
	};
}
function encodeChunk(chunk2) {
	if (!(chunk2 instanceof Uint8Array)) return { v: chunk2 };
	const text = decodeUtf8(chunk2);
	return text !== null ? { t: text } : { b: encodeBase64url(chunk2) };
}
const utf8Decoder = new TextDecoder("utf-8", {
	fatal: true,
	ignoreBOM: true
});
function decodeUtf8(bytes) {
	try {
		return utf8Decoder.decode(bytes);
	} catch {
		return null;
	}
}
function encodeBase64url(bytes) {
	let binary = "";
	for (let i = 0; i < bytes.length; i += 32768) binary += String.fromCharCode(...bytes.subarray(i, i + 32768));
	return btoa(binary).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}
const types = [
	{
		marker: markers.readableStream,
		is: (value) => value instanceof ReadableStream,
		read(value) {
			const reader = value.getReader();
			return {
				next: () => reader.read(),
				toLine: chunkToLine,
				cancel: () => reader.cancel()
			};
		}
	},
	{
		marker: markers.promise,
		is: isPromise,
		read: (value) => ({
			next: () => value,
			toLine: (v) => ({
				line: { v },
				isLast: true
			}),
			cancel: () => {}
		})
	},
	{
		marker: markers.asyncIterable,
		is: (value) => typeof value === "object" && value !== null && Symbol.asyncIterator in value,
		read(value) {
			const iterator = value[Symbol.asyncIterator]();
			return {
				next: () => iterator.next(),
				toLine: chunkToLine,
				cancel: () => iterator.return?.()
			};
		}
	}
];
const idsByPageContext = /* @__PURE__ */ new WeakMap();
function getReplacer(pageContext) {
	let ids = idsByPageContext.get(pageContext);
	if (!ids) idsByPageContext.set(pageContext, ids = {
		byValue: /* @__PURE__ */ new Map(),
		idNext: 0
	});
	const streamedValues = [];
	const replacer = (_key, value) => {
		const type = types.find((type2) => type2.is(value));
		if (!type) return void 0;
		let streamedValue = ids.byValue.get(value);
		if (!streamedValue) {
			streamedValue = {
				id: ids.idNext++,
				type,
				value
			};
			ids.byValue.set(value, streamedValue);
			streamedValues.push(streamedValue);
		}
		return { replacement: type.marker + streamedValue.id };
	};
	return {
		replacer,
		streamedValues
	};
}
function humanizeTime(milliseconds) {
	const seconds = milliseconds / 1e3;
	if (seconds < 120) {
		const n = round(seconds);
		return `${n} second${plural(n)}`;
	}
	{
		const n = round(seconds / 60);
		return `${n} minute${plural(n)}`;
	}
}
function round(n) {
	let rounded = n.toFixed(1);
	if (rounded.endsWith(".0")) rounded = rounded.slice(0, -2);
	return rounded;
}
function plural(n) {
	return n === "1" ? "" : "s";
}
function getPageConfig(pageId, pageConfigs) {
	const pageConfig = pageConfigs.find((p2) => p2.pageId === pageId);
	assert$1(pageConfigs.length > 0);
	assert$1(pageConfig);
	return pageConfig;
}
function getConfigValueFilePathToShowToUser(definedAtData) {
	if (!definedAtData || isArray(definedAtData) || definedAtData.definedBy) return null;
	const { filePathToShowToUser } = definedAtData;
	assert$1(filePathToShowToUser);
	return filePathToShowToUser;
}
function getHookFilePathToShowToUser(definedAtData) {
	const filePathToShowToUser = getConfigValueFilePathToShowToUser(definedAtData);
	assert$1(filePathToShowToUser);
	return filePathToShowToUser;
}
function getValuePrintable(value) {
	if ([null, void 0].includes(value)) return String(value);
	if ([
		"boolean",
		"number",
		"string"
	].includes(typeof value)) return JSON.stringify(value);
	return null;
}
function getExportPath(fileExportPathToShowToUser, configName) {
	if (!fileExportPathToShowToUser) return null;
	let [exportName, ...exportObjectPath] = fileExportPathToShowToUser;
	if (!exportName) return null;
	if (exportObjectPath.length === 0 && [
		"*",
		"default",
		configName
	].includes(exportName)) return null;
	assert$1(exportName !== "*");
	let prefix2 = "";
	let suffix = "";
	if (exportName === "default") prefix2 = "export default";
	else {
		prefix2 = "export";
		exportObjectPath = [exportName, ...exportObjectPath];
	}
	exportObjectPath.forEach((prop) => {
		prefix2 = `${prefix2} { ${prop}`;
		suffix = ` }${suffix}`;
	});
	return prefix2 + suffix;
}
function getConfigDefinedAt(sentenceBegin, configName, definedAtData) {
	return `${begin(sentenceBegin, configName)} at ${getDefinedAtString(definedAtData, configName)}`;
}
function getConfigDefinedAtOptional(sentenceBegin, configName, definedAtData) {
	if (!definedAtData) return `${begin(sentenceBegin, configName)} internally`;
	else return `${begin(sentenceBegin, configName)} at ${getDefinedAtString(definedAtData, configName)}`;
}
function begin(sentenceBegin, configName) {
	return `${sentenceBegin} ${pc.cyan(configName)} defined`;
}
function getDefinedAtString(definedAtData, configName) {
	let files;
	if (isArray(definedAtData)) files = definedAtData;
	else files = [definedAtData];
	assert$1(files.length >= 1);
	return files.map((definedAt) => {
		if (definedAt.definedBy) return getDefinedByString(definedAt, configName);
		const { filePathToShowToUser, fileExportPathToShowToUser } = definedAt;
		const exportPath = getExportPath(fileExportPathToShowToUser, configName);
		if (exportPath) return `${filePathToShowToUser} > ${pc.cyan(exportPath)}`;
		else return filePathToShowToUser;
	}).join(" / ");
}
function getDefinedByString(definedAt, configName) {
	if (definedAt.definedBy === "api") return `API call ${pc.cyan(`${definedAt.operation}({ vikeConfig: { ${configName} } })`)}`;
	const { definedBy } = definedAt;
	if (definedBy === "cli") return `CLI option ${pc.cyan(`--${configName}`)}`;
	if (definedBy === "env") return `environment variable ${pc.cyan(`VIKE_CONFIG="{${configName}}"`)}`;
	assert$1(false);
}
function getConfigValueTyped(configValue, configName, type) {
	const { value, definedAtData } = configValue;
	if (type) assertConfigValueType(value, type, configName, definedAtData);
	return configValue;
}
function assertConfigValueType(value, type, configName, definedAtData) {
	assert$1(value !== null);
	const typeActual = typeof value;
	if (typeActual === type) return;
	const valuePrintable = getValuePrintable(value);
	const problem = valuePrintable !== null ? `value ${pc.cyan(valuePrintable)}` : `type ${pc.cyan(typeActual)}`;
	assertUsage$1(false, `${getConfigDefinedAtOptional("Config", configName, definedAtData)} has an invalid ${problem}: it should be a ${pc.cyan(type)} instead`);
}
function getConfigValueRuntime(pageConfig, configName, type) {
	const configValue = pageConfig.configValues[configName];
	if (!configValue) return null;
	return getConfigValueTyped(configValue, configName, type);
}
const globalObject$a = /* @__PURE__ */ getGlobalObject("hooks/getHook.ts", {});
function getHookFromPageContext(pageContext, hookName) {
	if (!(hookName in pageContext.exports)) return null;
	const { hooksTimeout } = pageContext.config;
	const hookTimeout = getHookTimeout(hooksTimeout, hookName);
	const hookFn = pageContext.exports[hookName];
	if (hookFn === null) return null;
	const file = pageContext.exportsAll[hookName][0];
	assert$1(file.exportValue === hookFn);
	const hookFilePath = file.filePath;
	assert$1(hookFilePath);
	return getHook(hookFn, hookName, hookFilePath, hookTimeout);
}
function getHooksFromPageContextNew(hookName, pageContext) {
	const { hooksTimeout } = pageContext.config;
	const hookTimeout = getHookTimeout(hooksTimeout, hookName);
	const hooks = [];
	pageContext.exportsAll[hookName]?.forEach((val) => {
		const hookFn = val.exportValue;
		if (hookFn === null) return;
		const hookFilePath = val.filePath;
		assert$1(hookFilePath);
		hooks.push(getHook(hookFn, hookName, hookFilePath, hookTimeout));
	});
	return hooks;
}
function getHookFromPageConfigGlobal(pageConfigGlobal, hookName) {
	const configValue = pageConfigGlobal.configValues[hookName];
	if (!configValue?.value) return null;
	const { hookFn, hookFilePath } = getHookFromConfigValue(configValue);
	return getHook(hookFn, hookName, hookFilePath, getHookTimeoutGlobal(hookName));
}
function getHooksFromPageConfigGlobalCumulative(pageConfigGlobal, hookName) {
	const configValue = pageConfigGlobal.configValues[hookName];
	if (!configValue?.value) return [];
	const val = configValue.value;
	assert$1(isArray(val));
	return val.map((v, i) => {
		const hookFn = v;
		const hookTimeout = getHookTimeoutGlobal(hookName);
		assert$1(isArray(configValue.definedAtData));
		return getHook(hookFn, hookName, getHookFilePathToShowToUser(configValue.definedAtData[i]), hookTimeout);
	});
}
function getHookTimeoutGlobal(hookName) {
	return getHookTimeoutDefault(hookName);
}
function getHook(hookFn, hookName, hookFilePath, hookTimeout) {
	assert$1(hookFilePath);
	assertHookFn(hookFn, {
		hookName,
		hookFilePath
	});
	return {
		hookFn,
		hookName,
		hookFilePath,
		hookTimeout
	};
}
function getHookFromConfigValue(configValue) {
	const hookFn = configValue.value;
	assert$1(hookFn);
	return {
		hookFn,
		hookFilePath: getHookFilePathToShowToUser(configValue.definedAtData)
	};
}
function assertHookFn(hookFn, { hookName, hookFilePath }) {
	assert$1(hookName && hookFilePath);
	assert$1(!hookName.endsWith(")"));
	assert$1(!hookFilePath.endsWith(" "));
	assertUsage$1(isCallable$1(hookFn), `Hook ${hookName}() defined by ${hookFilePath} should be a function`);
}
function getHookTimeout(hooksTimeoutProvidedByUser, hookName) {
	const hooksTimeoutProvidedbyUserNormalized = getHooksTimeoutProvidedByUserNormalized(hooksTimeoutProvidedByUser);
	if (hooksTimeoutProvidedbyUserNormalized === false) return {
		error: false,
		warning: false
	};
	const providedbyUser = hooksTimeoutProvidedbyUserNormalized[hookName];
	const hookTimeout = getHookTimeoutDefault(hookName);
	if (providedbyUser?.error !== void 0) hookTimeout.error = providedbyUser.error;
	if (providedbyUser?.warning !== void 0) hookTimeout.warning = providedbyUser.warning;
	return hookTimeout;
}
function getHooksTimeoutProvidedByUserNormalized(hooksTimeoutProvidedByUser) {
	if (hooksTimeoutProvidedByUser === void 0) return {};
	if (hooksTimeoutProvidedByUser === false) return false;
	assertUsage$1(isObject$1(hooksTimeoutProvidedByUser), `Setting ${pc.cyan("hooksTimeout")} should be ${pc.cyan("false")} or an object`);
	const hooksTimeoutProvidedByUserNormalized = {};
	Object.entries(hooksTimeoutProvidedByUser).forEach(([hookName, hookTimeoutProvidedbyUser]) => {
		if (hookTimeoutProvidedbyUser === false) {
			hooksTimeoutProvidedByUserNormalized[hookName] = {
				error: false,
				warning: false
			};
			return;
		}
		assertUsage$1(isObject$1(hookTimeoutProvidedbyUser), `Setting ${pc.cyan(`hooksTimeout.${hookName}`)} should be ${pc.cyan("false")} or an object`);
		const [error, warning] = ["error", "warning"].map((timeoutName) => {
			const timeoutVal = hookTimeoutProvidedbyUser[timeoutName];
			if (timeoutVal === void 0 || timeoutVal === false) return timeoutVal;
			const errPrefix = `Setting ${pc.cyan(`hooksTimeout.${hookName}.${timeoutName}`)} should be`;
			assertUsage$1(typeof timeoutVal === "number", `${errPrefix} ${pc.cyan("false")} or a number`);
			assertUsage$1(timeoutVal > 0, `${errPrefix} a positive number`);
			return timeoutVal;
		});
		hooksTimeoutProvidedByUserNormalized[hookName] = {
			error,
			warning
		};
	});
	return hooksTimeoutProvidedByUserNormalized;
}
function getHookTimeoutDefault(hookName) {
	if (hookName === "onBeforeRoute") return {
		error: 5e3,
		warning: 1e3
	};
	if (globalObject$a.isPrerendering) return {
		error: 12e4,
		warning: 3e4
	};
	else assert$1(!hookName.toLowerCase().includes("prerender"));
	return {
		error: 3e4,
		warning: 4e3
	};
}
function compareString(str1, str2) {
	if (str1.toLowerCase() < str2.toLowerCase()) return -1;
	if (str1.toLowerCase() > str2.toLowerCase()) return 1;
	return 0;
}
function isPropertyGetter(obj, prop) {
	const descriptor = Object.getOwnPropertyDescriptor(obj, prop);
	return !!descriptor && !("value" in descriptor) && !!descriptor.get;
}
function getPublicProxy(obj, objName, skipOnInternalProp, fallback) {
	return new Proxy(obj, { get: (_, prop) => getProp(prop, obj, objName, skipOnInternalProp, fallback) });
}
function getProp(prop, ...args) {
	const [obj, objName, skipOnInternalProp, fallback] = args;
	const propStr = String(prop);
	if (prop === "_isProxyObject") return true;
	if (prop === "dangerouslyUseInternals") {
		args[2] = true;
		return getPublicProxy(...args);
	}
	if (!skipOnInternalProp) onInternalProp(propStr, objName);
	if (prop === "_originalObject") return obj;
	if (fallback && !(prop in obj)) return fallback(prop);
	const val = obj[prop];
	onNotSerializable(propStr, val, objName);
	return val;
}
function onNotSerializable(propStr, val, objName) {
	if (val !== NOT_SERIALIZABLE) return;
	const propName = getPropAccessNotation(propStr);
	assert$1(isBrowser());
	assertUsage$1(false, `Can't access ${objName}${propName} on the client side. Because it can't be serialized, see server logs.`);
}
function onInternalProp(propStr, objName) {
	assert$1(!isBrowser());
	if (propStr === "_configFromHook") return;
	if (propStr.startsWith("_")) assertWarning(false, `Using internal ${objName}.${propStr} — https://vike.dev/warning/internals`, {
		onlyOnce: true,
		showStackTrace: true
	});
}
function getGlobalContextPublicShared(globalContext) {
	assert$1(globalContext._isOriginalObject);
	return getPublicProxy(globalContext, "globalContext");
}
function getPageContextPublicShared(pageContext) {
	assert$1(!pageContext._isProxyObject);
	assert$1(!pageContext.globalContext);
	assert$1(pageContext._isOriginalObject);
	if (!("_pageId" in pageContext)) Object.defineProperty(pageContext, "_pageId", {
		get() {
			assertWarning(false, "pageContext._pageId has been renamed to pageContext.pageId", {
				showStackTrace: true,
				onlyOnce: true
			});
			return this.pageId;
		},
		enumerable: false
	});
	const globalContextPublic = getGlobalContextPublicShared(pageContext._globalContext);
	return getPublicProxy(pageContext, "pageContext", true, (prop) => {
		if (prop === "globalContext") return globalContextPublic;
		if (prop in globalContextPublic) return globalContextPublic[prop];
	});
}
function assertPropertyGetters(pageContext) {
	[
		"urlPathname",
		"urlParsed",
		"url",
		"pageExports"
	].forEach((prop) => {
		if (pageContext.prop) assert$1(isPropertyGetter(pageContext, prop));
	});
}
const globalObject$9 = /* @__PURE__ */ getGlobalObject("utils/execHook.ts", {
	userHookErrors: /* @__PURE__ */ new WeakMap(),
	pageContext: null
});
async function execHookGlobal(hookName, globalContext, getGlobalContextPublic) {
	const hooks = getHooksFromPageConfigGlobalCumulative(globalContext._pageConfigGlobal, hookName);
	const globalContextPublic = getGlobalContextPublic(globalContext);
	await Promise.all(hooks.map(async (hook) => {
		await execHookBaseAsync(() => hook.hookFn(globalContextPublic), hook, globalContext, null);
	}));
}
async function execHookList(hooks, pageContext, getPageContextPublic) {
	if (!hooks.length) return [];
	const pageContextPublic = getPageContextPublic(pageContext);
	return await Promise.all(hooks.map(async (hook) => {
		const hookReturn = await execHookBaseAsync(() => hook.hookFn(pageContextPublic), hook, pageContext._globalContext, pageContextPublic);
		return {
			...hook,
			hookReturn
		};
	}));
}
async function execHookSingle(hook, pageContext, getPageContextPublic) {
	const { hookReturn } = (await execHookList([hook], pageContext, getPageContextPublic))[0];
	assertUsage$1(hookReturn === void 0, `The ${hook.hookName}() hook defined by ${hook.hookFilePath} isn't allowed to return a value`);
}
async function execHookSingleWithReturn(hook, pageContext, getPageContextPublic) {
	const { hookReturn } = (await execHookList([hook], pageContext, getPageContextPublic))[0];
	return { hookReturn };
}
function isUserHookError(err) {
	if (!isObject$1(err)) return false;
	return globalObject$9.userHookErrors.get(err) ?? false;
}
function execHookSingleSync(hook, globalContext, pageContext, getPageContextPublic, hookFnCaller) {
	const pageContextPublic = pageContext && getPageContextPublic(pageContext);
	return { hookReturn: execHookBase(hookFnCaller ? () => hookFnCaller(pageContextPublic) : () => hook.hookFn(pageContextPublic), hook, globalContext, pageContextPublic) };
}
function execHookBaseAsync(hookFnCaller, hook, globalContext, pageContextPublic) {
	const { hookName, hookFilePath, hookTimeout: { error: timeoutErr, warning: timeoutWarn } } = hook;
	let resolve;
	let reject;
	const promise2 = new Promise((resolve_, reject_) => {
		resolve = (ret) => {
			clearTimeouts();
			resolve_(ret);
		};
		reject = (err) => {
			clearTimeouts();
			reject_(err);
		};
	});
	const clearTimeouts = () => {
		if (currentTimeoutWarn) clearTimeout(currentTimeoutWarn);
		if (currentTimeoutErr) clearTimeout(currentTimeoutErr);
	};
	const currentTimeoutWarn = isNotDisabled(timeoutWarn) && setTimeout(() => {
		assertWarning(false, `The ${hookName}() hook defined by ${hookFilePath} is slow: it's taking more than ${humanizeTime(timeoutWarn)} (https://vike.dev/hooksTimeout)`, { onlyOnce: false });
	}, timeoutWarn);
	const currentTimeoutErr = isNotDisabled(timeoutErr) && setTimeout(() => {
		const err = getProjectError(`The ${hookName}() hook defined by ${hookFilePath} timed out: it didn't finish after ${humanizeTime(timeoutErr)} (https://vike.dev/hooksTimeout)`);
		reject(err);
	}, timeoutErr);
	(async () => {
		try {
			const ret = await execHookBase(hookFnCaller, hook, globalContext, pageContextPublic);
			resolve(ret);
		} catch (err) {
			if (isObject$1(err)) globalObject$9.userHookErrors.set(err, {
				hookName,
				hookFilePath
			});
			reject(err);
		}
	})();
	return promise2;
}
function execHookBase(hookFnCaller, hook, globalContext, pageContext) {
	const { hookName, hookFilePath } = hook;
	assert$1(hookName !== "onHookCall");
	const configValue = globalContext._pageConfigGlobal.configValues["onHookCall"];
	const callOriginal = () => withProvidedPageContext(pageContext, hookFnCaller);
	if (!configValue?.value) return callOriginal();
	let originalCalled = false;
	let originalReturn;
	let originalError;
	let originalThrew = false;
	let call = () => {
		originalCalled = true;
		try {
			originalReturn = callOriginal();
		} catch (err) {
			originalThrew = true;
			originalError = err;
			throw err;
		}
		if (originalReturn instanceof Promise) originalReturn.catch((err) => {
			originalError = err;
		});
		return originalReturn;
	};
	for (const onHookCall of configValue.value) {
		const hookPublic = {
			name: hookName,
			filePath: hookFilePath,
			call
		};
		call = () => {
			(async () => {
				try {
					await onHookCall(hookPublic, pageContext);
				} catch (err) {
					if (err !== originalError) console.error(err);
				}
			})();
			assertUsage$1(originalCalled, "onHookCall() must run hook.call()");
			return originalReturn;
		};
	}
	call();
	if (originalThrew) throw originalError;
	return originalReturn;
}
function isNotDisabled(timeout) {
	return !!timeout && timeout !== 1e400;
}
function withProvidedPageContext(pageContext, fn) {
	const pageContextPrevious = globalObject$9.pageContext;
	globalObject$9.pageContext = pageContext;
	try {
		return fn();
	} finally {
		globalObject$9.pageContext = pageContextPrevious;
	}
}
function isPlainObject(value) {
	if (typeof value !== "object" || value === null) return false;
	if (Object.getPrototypeOf(value) === null) return true;
	return value.constructor.name === "Object";
}
async function resolveRouteFunction(routeFunction, pageContext, routeFunctionFilePath) {
	let { hookReturn: result } = execHookSingleSync({
		hookFn: routeFunction,
		hookFilePath: routeFunctionFilePath,
		hookName: "route"
	}, pageContext._globalContext, pageContext, getPageContextPublicShared);
	assertSyncRouting(result, `The Route Function ${routeFunctionFilePath}`);
	result = await result;
	if (result === false) return null;
	if (result === true) result = {};
	assertUsage$1(isPlainObject(result), `The Route Function ${routeFunctionFilePath} should return a boolean or a plain JavaScript object (but it's ${pc.cyan(`typeof result === ${JSON.stringify(typeof result)}`)} instead)`);
	if ("match" in result) {
		const { match: match2 } = result;
		assertUsage$1(typeof match2 === "boolean", `The ${pc.cyan("match")} value returned by the Route Function ${routeFunctionFilePath} should be a boolean.`);
		if (!match2) return null;
	}
	let precedence = null;
	if ("precedence" in result) {
		precedence = result.precedence;
		assertUsage$1(typeof precedence === "number", `The ${pc.cyan("precedence")} value returned by the Route Function ${routeFunctionFilePath} should be a number.`);
	}
	assertRouteParams(result, `The ${pc.cyan("routeParams")} object returned by the Route Function ${routeFunctionFilePath} should`);
	const routeParams = result.routeParams || {};
	assertUsage$1(!("pageContext" in result), `Providing ${pc.cyan("pageContext")} in Route Functions is prohibited, see https://vike.dev/route-function#cannot-provide-pagecontext`);
	assert$1(isPlainObject(routeParams));
	Object.keys(result).forEach((key) => {
		assertUsage$1(key === "match" || key === "routeParams" || key === "precedence", `The Route Function ${routeFunctionFilePath} returned an object with an unknown property ${pc.cyan(key)} (the known properties are ${pc.cyan("match")}, ${pc.cyan("routeParams")}, and ${pc.cyan("precedence")})`);
	});
	return {
		precedence,
		routeParams
	};
}
function assertSyncRouting(res, errPrefix) {
	assertWarning(!isPromise(res), `${errPrefix} returned a promise, but asynchronous routing is deprecated and will be removed in the next major release, see https://vike.dev/route-function#async`, { onlyOnce: true });
}
function warnDeprecatedAllowKey() {
	assertWarning(false, `${pc.cyan("iKnowThePerformanceRisksOfAsyncRouteFunctions")} is deprecated and will be removed in the next major release`, { onlyOnce: true });
}
function assertRouteParams(result, errPrefix) {
	assert$1(errPrefix.endsWith(" should"));
	if (!hasProp(result, "routeParams")) return;
	assertUsage$1(hasProp(result, "routeParams", "string{}"), `${errPrefix} be ${pc.bold("Record<string, string>")}`);
}
const passToClientBuiltInPageContext = [
	"abortReason",
	"_urlRewrite",
	"_urlRedirect",
	"abortStatusCode",
	"_abortCall",
	pageContextInitIsPassedToClient,
	"pageId",
	"routeParams",
	"data"
];
const pageToClientBuiltInPageContextError = [
	"pageProps",
	"is404",
	"isErrorPage"
];
function getPageContextClientSerialized(pageContext, isHtmlJsonScript) {
	const passToClientPageContext = getPassToClientPageContext(pageContext);
	const res = applyPassToClient(passToClientPageContext, pageContext);
	const pageContextClient = res.objClient;
	if (res.objClientProps.some((prop) => getPropVal(pageContext._pageContextInit, prop))) pageContextClient[pageContextInitIsPassedToClient] = true;
	const { replacer, streamedValues } = getReplacer(pageContext);
	return {
		pageContextSerialized: serializeObject(pageContextClient, passToClientPageContext, "pageContext", isHtmlJsonScript, replacer),
		streamedValues
	};
}
function getGlobalContextClientSerialized(pageContext, isHtmlJsonScript) {
	const passToClient = pageContext._passToClient;
	return serializeObject(applyPassToClient(passToClient, pageContext._globalContext).objClient, passToClient, "globalContext", isHtmlJsonScript);
}
function serializeObject(obj, passToClient, objName, isHtmlJsonScript, replacer) {
	let serialized;
	try {
		serialized = serializeValue(obj, isHtmlJsonScript, void 0, replacer);
	} catch (err) {
		const h = (s) => pc.cyan(s);
		let hasWarned = false;
		const propsNonSerializable = [];
		passToClient.forEach((prop) => {
			const res = getPropVal(obj, prop);
			if (!res) return;
			const { value } = res;
			const varName = `${objName}${getPropKeys(prop).map(getPropAccessNotation).join("")}`;
			try {
				serializeValue(value, isHtmlJsonScript, varName, replacer);
			} catch (err2) {
				propsNonSerializable.push(prop);
				if (prop === "_configFromHook") {
					let pathString = "";
					if (isJsonSerializerError(err2)) pathString = err2.pathString;
					assertUsage$1(false, `Cannot serialize config value ${h(pathString)} set by useConfig()`);
				}
				let msg = [`${h(varName)} can't be serialized and, therefore, can't be passed to the client side.`, `Make sure ${h(varName)} is serializable, or remove ${h(JSON.stringify(prop))} from ${h("passToClient")}.`].join(" ");
				if (isJsonSerializerError(err2)) msg = `${msg} Serialization error: ${err2.messageCore}.`;
				else {
					console.warn("Serialization error:");
					console.warn(err2);
					msg = `${msg} The serialization failed because of the error printed above.`;
				}
				assertWarning(false, msg, { onlyOnce: false });
				hasWarned = true;
			}
		});
		assert$1(hasWarned);
		propsNonSerializable.forEach((prop) => {
			obj[getPropKeys(prop)[0]] = NOT_SERIALIZABLE;
		});
		try {
			serialized = serializeValue(obj, isHtmlJsonScript, void 0, replacer);
		} catch (err2) {
			assert$1(false);
		}
	}
	return serialized;
}
function serializeValue(value, isHtmlJsonScript, varName, replacer) {
	return stringify(value, {
		forbidReactElements: true,
		valueName: varName,
		replacer,
		htmlScriptSafe: {
			escapeScripts: true,
			escapeURLs: isHtmlJsonScript
		}
	});
}
function getPassToClientPageContext(pageContext) {
	assertPageContext(pageContext);
	let passToClient = [...pageContext._passToClient, ...passToClientBuiltInPageContext];
	if (isErrorPage(pageContext.pageId, pageContext._globalContext._pageConfigs)) {
		assert$1(hasProp(pageContext, "is404", "boolean"));
		passToClient.push(...pageToClientBuiltInPageContextError);
	}
	passToClient = unique(passToClient);
	return passToClient;
}
function getPageContextClientSerializedAbort(pageContext, isHtmlJsonScript) {
	assert$1(pageContext._urlRedirect || pageContext._urlRewrite || pageContext.abortStatusCode);
	assert$1(pageContext._abortCall);
	assert$1(pageContext._abortCaller);
	delete pageContext._abortCaller;
	const unknownProps = Object.keys(pageContext).filter((prop) => ![
		"_abortCall",
		"_urlRedirect",
		"_urlRewrite",
		"abortStatusCode",
		"abortReason",
		"is404",
		"pageProps"
	].includes(prop));
	if (!pageContext._isLegacyRenderErrorPage) assert$1(unknownProps.length === 0);
	else assertWarning(unknownProps.length === 0, [
		"The following pageContext values won't be available on the client-side:",
		unknownProps.map((p2) => `  pageContext[${JSON.stringify(p2)}]`),
		"Use `throw render()` instead of `throw RenderErrorPage()`"
	].join("\n"), { onlyOnce: false });
	return serializeValue(pageContext, isHtmlJsonScript);
}
function applyPassToClient(passToClient, obj) {
	const objClient = {};
	const objClientProps = [];
	passToClient.forEach((prop) => {
		const res = getPropVal(obj, prop);
		if (!res) return;
		const { value } = res;
		setPropVal(objClient, prop, value);
		objClientProps.push(prop);
	});
	return {
		objClient,
		objClientProps
	};
}
function assertPageContext(pageContext) {
	assertUsage$1(hasProp(pageContext, "pageId", "string"), `${pc.bold("pageContext.pageId")} should be a ${pc.bold("string")}`);
	assertRouteParams(pageContext, `${pc.bold("pageContext.routeParams")} should`);
}
function import_(id) {
	id = fixWindowsBug(id);
	return import(
		/*webpackIgnore: true*/
		id
);
}
const prefix = "file://";
function fixWindowsBug(id) {
	if (process.platform === "win32" && isAbsolute(id) && !id.startsWith(prefix)) return prefix + id;
	else return id;
}
function isAbsolute(path) {
	return /^[/\\](?![/\\])|^[/\\]{2}(?!\.)|^[A-Za-z]:[/\\]/.test(path);
}
function getPageContextPublicServer(pageContext) {
	assertPropertyGetters(pageContext);
	return getPageContextPublicShared(pageContext);
}
async function resolvePageContextCspNone(pageContext) {
	if (pageContext.cspNonce) return null;
	const { csp } = pageContext.config;
	const pageContextAddendum = { cspNonce: null };
	if (csp?.nonce) {
		if (csp.nonce === true) pageContextAddendum.cspNonce = await generateNonce();
		else pageContextAddendum.cspNonce = await csp.nonce(getPageContextPublicServer(pageContext));
	}
	return pageContextAddendum;
}
async function generateNonce() {
	let cryptoModule;
	try {
		cryptoModule = (await import_("crypto")).default;
	} catch {
		return Math.random().toString(36).substring(2, 18);
	}
	return cryptoModule.randomBytes(16).toString("base64url");
}
function inferNonceAttr(pageContext) {
	return pageContext.cspNonce ? ` nonce="${pageContext.cspNonce}"` : "";
}
function addCspResponseHeader(pageContext, headersResponse) {
	assert$1(pageContext.cspNonce === null || typeof pageContext.cspNonce === "string");
	if (!pageContext.cspNonce) return;
	if (headersResponse.get("Content-Security-Policy")) return;
	headersResponse.set("Content-Security-Policy", `script-src 'self' 'nonce-${pageContext.cspNonce}'`);
}
const scriptCommonAttrs = "type=\"module\" async";
function inferPreloadTag(pageAsset) {
	const { src, assetType, mediaType, integrity } = pageAsset;
	return `<link ${[
		`rel="${getRel(pageAsset)}"`,
		`href="${src}"`,
		!assetType ? null : `as="${assetType}"`,
		!mediaType ? null : `type="${mediaType}"`,
		!isCrossOrigin(pageAsset) ? null : "crossorigin",
		!integrity ? null : `integrity="${integrity}"`
	].filter(Boolean).join(" ")}>`;
}
function inferAssetTag(pageAsset, pageContext) {
	const { src, assetType, mediaType } = pageAsset;
	const integrityAttr = inferIntegrityAttr(pageAsset);
	if (assetType === "script") {
		assert$1(mediaType === "text/javascript");
		const nonceAttr = inferNonceAttr(pageContext);
		return `<script src="${src}" ${scriptCommonAttrs}${nonceAttr}${integrityAttr}><\/script>`;
	}
	if (assetType === "style") return `<link rel="stylesheet" type="text/css" href="${src}"${integrityAttr}>`;
	assert$1(false, { pageAsset });
}
function inferEarlyHintLink(pageAsset) {
	const { src, assetType } = pageAsset;
	const rel = getRel(pageAsset);
	return [
		`<${src}>`,
		`rel=${rel}`,
		!assetType ? null : `as=${assetType}`
	].filter(Boolean).join("; ");
}
function getRel({ assetType }) {
	if (assetType === "script") return "modulepreload";
	return "preload";
}
function isCrossOrigin({ src, assetType, integrity }) {
	return assetType === "font" || !!integrity || src.startsWith("http://") || src.startsWith("https://");
}
function inferIntegrityAttr({ integrity }) {
	return !integrity ? "" : ` integrity="${integrity}" crossorigin`;
}
const scriptRE = /(<script\b(?:\s[^>]*>|>))(.*?)<\/script>/gims;
const srcRE = /\bsrc\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s'">]+))/im;
const typeRE = /\btype\s*=\s*(?:"([^"]+)"|'([^']+)'|([^\s'">]+))/im;
function mergeScriptTags(scriptTagsHtml, pageContext) {
	let scriptTag = "";
	const scripts = parseScripts(scriptTagsHtml);
	{
		const scriptsModule = scripts.filter(({ isModule }) => isModule);
		if (scriptsModule.length === 1) scriptTag += scriptsModule[0].outerHtml;
		else {
			const contents = [];
			scriptsModule.forEach(({ src, innerHtml }) => {
				const hasInnerHtml = !!innerHtml.trim();
				if (src) {
					assert$1(!hasInnerHtml);
					contents.push(`import(${JSON.stringify(src)});`);
				} else if (hasInnerHtml) {
					innerHtml = innerHtml.split("\n").filter(Boolean).join("\n");
					contents.push(innerHtml);
				}
			});
			if (contents.length > 0) {
				const nonceAttr = inferNonceAttr(pageContext);
				scriptTag += `<script ${scriptCommonAttrs}${nonceAttr}>
${contents.join("\n")}
<\/script>`;
			}
		}
	}
	scripts.filter(({ isModule }) => !isModule).forEach(({ outerHtml }) => {
		scriptTag += outerHtml;
	});
	return scriptTag;
}
function parseScripts(htmlString) {
	const scripts = [];
	let match2;
	while (match2 = scriptRE.exec(htmlString)) {
		const [outerHtml, openTag, innerHtml] = match2;
		assert$1(outerHtml && openTag && innerHtml !== void 0);
		let isModule = false;
		{
			const typeMatch = openTag.match(typeRE);
			isModule = (typeMatch && (typeMatch[1] || typeMatch[2] || typeMatch[3])) === "module";
		}
		let src = null;
		{
			const srcMatch = openTag.match(srcRE);
			src = srcMatch && (srcMatch[1] || srcMatch[2] || srcMatch[3]) || "";
		}
		scripts.push({
			isModule,
			src,
			innerHtml,
			outerHtml
		});
	}
	return scripts;
}
const htmlElementId_pageContext = "vike_pageContext";
const htmlElementId_globalContext = "vike_globalContext";
function isFontFallback(asset, pageAssets) {
	if (asset.assetType !== "font") return false;
	const fontUrlBase = removeFileExtensionAndHash(asset.src);
	return pageAssets.some((assetOther) => {
		return assetOther.assetType === "font" && removeFileExtensionAndHash(assetOther.src) === fontUrlBase;
	});
}
function removeFileExtensionAndHash(assetUrl) {
	assert$1(!assetUrl.includes("\\"));
	assert$1(!assetUrl.endsWith(".js"));
	const paths = assetUrl.split("/");
	{
		const filenameParts = paths[paths.length - 1].split(".");
		assert$1(filenameParts.length >= 2);
		const filenameBase = filenameParts.slice(0, filenameParts.length === 2 ? -1 : -2);
		assert$1(filenameBase.length >= 1);
		paths[paths.length - 1] = filenameBase.join(".");
	}
	return paths.join("/");
}
assertIsNotBrowser();
const ansiRegex = getAnsiRegex();
function stripAnsi(string) {
	return string.replace(ansiRegex, "");
}
function getAnsiRegex() {
	const pattern = ["[\\u001B\\u009B][[\\]()#;?]*(?:(?:(?:(?:;[-a-zA-Z\\d\\/#&.:=?%@~_]+)*|[a-zA-Z\\d]+(?:;[-a-zA-Z\\d\\/#&.:=?%@~_]*)*)?\\u0007)", "(?:(?:\\d{1,4}(?:;\\d{0,4})*)?[\\dA-PR-TZcf-nq-uy=><~]))"].join("|");
	return new RegExp(pattern, "g");
}
function hasRed(str) {
	return str.includes("\x1B[31m");
}
function objectReplace(objOld, objNew, except) {
	Object.keys(objOld).filter((key) => true).forEach((key) => delete objOld[key]);
	Object.defineProperties(objOld, Object.getOwnPropertyDescriptors(objNew));
}
const timeoutDefault = 25e3;
function genPromise({ timeout = timeoutDefault } = {}) {
	let resolve;
	let reject;
	let finished = false;
	const promise_internal = new Promise((resolve_, reject_) => {
		resolve = (...args) => {
			finished = true;
			timeoutClear();
			return resolve_(...args);
		};
		reject = (...args) => {
			finished = true;
			timeoutClear();
			return reject_(...args);
		};
	});
	const timeoutClear = () => timeouts.forEach((t) => clearTimeout(t));
	const timeouts = [];
	let promise2;
	if (!timeout) promise2 = promise_internal;
	else promise2 = new Proxy(promise_internal, { get(target, prop) {
		if (prop === "then" && !finished) {
			const err = /* @__PURE__ */ new Error(`Promise hasn't resolved after ${humanizeTime(timeout)}`);
			timeouts.push(setTimeout(() => {
				assert$1(err.stack);
				assertWarning(false, removeStackErrorPrefix(err.stack), { onlyOnce: false });
			}, timeout));
		}
		const value = Reflect.get(target, prop);
		return typeof value === "function" ? value.bind(target) : value;
	} });
	return {
		promise: promise2,
		resolve,
		reject
	};
}
function removeStackErrorPrefix(errStack) {
	if (errStack.startsWith("Error: ")) errStack = errStack.slice(7);
	return errStack;
}
function genRandomId(length = 12) {
	let randomId = "";
	while (randomId.length < length) randomId += Math.random().toString(36).slice(2);
	randomId = randomId.slice(0, length);
	assert$1(/^[a-z0-9]+$/.test(randomId) && randomId.length === length);
	return randomId;
}
assertIsNotBrowser();
const globalObject$8 = /* @__PURE__ */ getGlobalObject("utils/getViteRPC.ts", { rpc: null });
const debug$3 = createDebug("vike:vite-rpc");
function getViteRPC() {
	globalObject$8.rpc ?? (globalObject$8.rpc = createRpcClient());
	return globalObject$8.rpc;
}
function createRpcClient() {
	const hot = void 0;
	assert$1(hot);
	const listeners = [];
	hot.on(`vike:rpc:response`, (dataResponse) => {
		if (debug$3.isActivated) debug$3("Response received", dataResponse);
		const { callId, functionReturn } = dataResponse;
		listeners.forEach((l) => {
			if (callId !== l.callId) return;
			l.cb(functionReturn);
			listeners.splice(listeners.indexOf(l), 1);
		});
	});
	return new Proxy({}, { get(_, functionName) {
		return async (...functionArgs) => {
			const hot2 = void 0;
			assert$1(hot2);
			const callId = genRandomId();
			const { promise: promise2, resolve } = genPromise({ timeout: 1e4 });
			listeners.push({
				callId,
				cb: (functionReturn2) => {
					resolve(functionReturn2);
				}
			});
			const dataRequest = {
				callId,
				functionName,
				functionArgs
			};
			if (debug$3.isActivated) debug$3("Request sent", dataRequest);
			await hot2.send("vike:rpc:request", dataRequest);
			return await promise2;
		};
	} });
}
function isRunnableDevEnvironment(environment) {
	return !!environment && "runner" in environment && !!environment.runner;
}
assertIsNotBrowser();
function isNonRunnableDevProcess() {
	if (globalThis.__VIKE__IS_NON_RUNNABLE_DEV === void 0) return false;
	assert$1(globalThis.__VIKE__IS_NON_RUNNABLE_DEV === true);
	return true;
}
function isVitest() {
	return typeof process !== "undefined" && typeof process.env !== "undefined" && "VITEST" in process.env;
}
assertIsNotBrowser();
const debug$2 = createDebug("vike:setup");
const setup = /* @__PURE__ */ getGlobalObject("utils/assertSetup.ts", {});
function onSetupRuntime() {
	if (debug$2.isActivated) debug$2("assertSetup()", (/* @__PURE__ */ new Error()).stack);
	if (isTest()) return;
	assertNodeEnvIsNotUndefinedString();
	if (!setup.viteDevServer && setup.isViteDev === void 0) {
		assertWarning(!isNodeEnvDev() || isNonRunnableDevProcess(), `The ${getEnvDescription()}, which is contradictory because the environment seems to be a production environment (Vite isn't loaded), see ${pc.underline("https://vike.dev/NODE_ENV")} and ${pc.underline("https://vike.dev/warning/setup")}`, { onlyOnce: true });
		assertUsage$1(!setup.vikeVitePlugin, `Vike's Vite plugin (the ${pc.cyan("vike/plugin")} module) shouldn't be loaded in production, see ${pc.underline("https://vike.dev/warning/setup")}`);
		assert$1(!setup.shouldNotBeProduction);
	} else {
		if (!setup.isPreview && !setup.vitePreviewServer && !setup.isPrerendering) assertWarning(isNodeEnvDev(), `The ${getEnvDescription()} while Vite is loaded, but Vite shouldn't be loaded in production, see ${pc.underline("https://vike.dev/warning/setup")}`, { onlyOnce: true });
		assert$1(setup.vikeVitePlugin);
		assert$1(setup.shouldNotBeProduction);
	}
}
function isTest() {
	return isVitest() || isNodeEnv("test");
}
function getEnvDescription() {
	const envType = `${isNodeEnvDev() ? "development" : "production"} environment`;
	return `environment is set to be a ${pc.bold(envType)} by ${pc.cyan(`process.env.NODE_ENV===${JSON.stringify(getNodeEnv())}`)}`;
}
function assertNodeEnvIsNotUndefinedString() {
	assertWarning(getNodeEnv() !== "undefined", `${pc.cyan("process.env.NODE_ENV===\"undefined\"")} which is unexpected: ${pc.cyan("process.env.NODE_ENV")} is allowed to be the *value* ${pc.cyan("undefined")} (i.e. ${pc.cyan("process.env.NODE_ENV===undefined")}) but it shouldn't be the *string* ${pc.cyan("\"undefined\"")} — see ${pc.underline("https://vike.dev/NODE_ENV")}`, { onlyOnce: true });
}
function isNodeEnvDev() {
	return getNodeEnv() === void 0 || isNodeEnv([
		"development",
		"dev",
		""
	]);
}
function isNodeEnv(value) {
	const values = Array.isArray(value) ? value : [value];
	const nodeEnv = getNodeEnv();
	return nodeEnv !== void 0 && values.includes(nodeEnv.toLowerCase());
}
function getNodeEnv() {
	let val;
	try {
		val = process.env.NODE_ENV;
	} catch {
		return;
	}
	return val;
}
function createErrorWithCleanStackTrace(errorMessage, numberOfStackTraceLinesToRemove2) {
	const err = new Error(errorMessage);
	err.stack = clean(err.stack, numberOfStackTraceLinesToRemove2);
	return err;
}
function clean(errStack, numberOfStackTraceLinesToRemove2) {
	if (!errStack) return errStack;
	const stackLines = splitByLine(errStack);
	let linesRemoved = 0;
	return stackLines.filter((line) => {
		if (line.includes(" (internal/") || line.includes(" (node:internal")) return false;
		if (linesRemoved < numberOfStackTraceLinesToRemove2 && isStackTraceLine(line)) {
			linesRemoved++;
			return false;
		}
		return true;
	}).join("\n");
}
function isStackTraceLine(line) {
	return line.startsWith("    at ");
}
function splitByLine(str) {
	return str.split(/\r?\n/);
}
const projectInfo = {
	projectName: "@brillout/vite-plugin-server-entry",
	npmPackageName: "@brillout/vite-plugin-server-entry",
	projectVersion: "0.7.24",
	githubRepository: "https://github.com/brillout/vite-plugin-server-entry"
};
const logLabel = `[${projectInfo.npmPackageName}@${projectInfo.projectVersion}]`;
const internalErrorPrefix = `${logLabel}[Bug]`;
const usageErrorPrefix = `${logLabel}[Wrong Usage]`;
const numberOfStackTraceLinesToRemove = 2;
function assert(condition, debugInfo) {
	if (condition) return;
	const debugStr = (() => {
		if (!debugInfo) return null;
		const debugInfoSerialized = typeof debugInfo === "string" ? debugInfo : "`" + JSON.stringify(debugInfo) + "`";
		return `Debug info (this is for the ${projectInfo.projectName} maintainers; you can ignore this): ${debugInfoSerialized}`;
	})();
	throw createErrorWithCleanStackTrace([
		`${internalErrorPrefix} You stumbled upon a bug in the source code of ${projectInfo.projectName}.`,
		`Reach out at ${projectInfo.githubRepository}/issues/new and include this error stack (the error stack is usually enough to fix the problem).`,
		"A maintainer will fix the bug (usually under 24 hours).",
		`Don't hesitate to reach out as it makes ${projectInfo.projectName} more robust.`,
		debugStr
	].filter(Boolean).join(" "), numberOfStackTraceLinesToRemove);
}
function assertUsage(condition, errorMessage) {
	if (condition) return;
	throw createErrorWithCleanStackTrace(`${usageErrorPrefix} ${errorMessage}`, numberOfStackTraceLinesToRemove);
}
const sepPosix = "/";
const sepWin32 = "\\";
function toPosixPath$1(path) {
	if (isPosix()) {
		assertPosixPath$1(path);
		return path;
	}
	if (isWin32()) {
		const pathPosix = path.split(sepWin32).join(sepPosix);
		assertPosixPath$1(pathPosix);
		return pathPosix;
	}
	assert(false);
}
function assertPosixPath$1(path) {
	assert(path && !path.includes(sepWin32), `Wrongly formatted path: ${path}`);
}
function isWin32() {
	return process.platform === "win32";
}
function isPosix() {
	return !isWin32();
}
function getCwdSafe() {
	if (typeof process == "undefined" || !("cwd" in process)) return null;
	return toPosixPath$1(process.cwd());
}
async function requireResolve(id, currentFilePath) {
	return (await getRequire(currentFilePath)).resolve(id);
}
async function getRequire(currentFilePath) {
	const { createRequire } = await import_("module");
	return createRequire(currentFilePath);
}
function isWebpackResolve(moduleResolve, cwd) {
	assert(process);
	return typeof moduleResolve === "number" || getFirstDir(moduleResolve) !== getFirstDir(cwd) || process.platform === "win32" && getSecondDir(moduleResolve) !== getSecondDir(cwd);
}
function getFirstDir(path) {
	return getDirs(path)[0];
}
function getSecondDir(path) {
	return getDirs(path)[1];
}
function getDirs(path) {
	assert(!path.startsWith("file:"));
	return toPosixPath$1(path).split("/").filter(Boolean);
}
const isDebug = (getDEBUG() ?? "").includes("vite-plugin-server-entry");
if (isDebug) Error.stackTraceLimit = 1e400;
function logDebug(...msgs) {
	console.log(`${logLabel}[DEBUG]`, ...msgs);
}
function getDEBUG() {
	let DEBUG2;
	try {
		DEBUG2 = process.env.DEBUG;
	} catch {}
	return DEBUG2;
}
function debugLogsRuntimeBegin(autoImporter) {
	if (!isDebug) return;
	logDebug("DEBUG_LOGS_RUNTIME [BEGIN]");
	try {
		logDebug("process.platform", JSON.stringify(process.platform));
	} catch {
		logDebug("process.platform", "undefined");
	}
	try {
		logDebug("process.release", JSON.stringify(process.release));
	} catch {
		logDebug("process.release", "undefined");
	}
	try {
		logDebug("navigator", JSON.stringify(navigator));
	} catch {
		logDebug("navigator", "undefined");
	}
	logDebug("cwd", getCwdSafe());
	logDebug("importer.status", autoImporter.status);
	if (autoImporter.status === "SET") {
		logDebug("importer.pluginVersion", autoImporter.pluginVersion);
		logDebug("importer.paths.autoImporterFilePathOriginal", autoImporter.paths.autoImporterFilePathOriginal);
		logDebug("importer.paths.autoImporterFilePathActual", autoImporter.paths.autoImporterFilePathActual);
		logDebug("importer.paths.serverEntryFilePathRelative", autoImporter.paths.serverEntryFilePathRelative);
	}
}
function debugLogsRuntimeEnd(info) {
	if (!isDebug) return;
	for (var key in info) logDebug(key, info[key]);
	logDebug("DEBUG_LOGS_RUNTIME [END]");
}
const serverEntryFileNameBase = "entry";
const serverEntryFileNameBaseAlternative = "entryLibraries";
const usageHintRollupEntryNames = "If you use rollupOptions.output.entryFileNames then make sure you don't change the file name of the production server entry";
async function crawlOutDir({ outDir, tolerateDoesNotExist, outFileSearch }) {
	let path;
	let fs;
	try {
		path = await import_("path");
		fs = await import_("fs");
	} catch {
		return false;
	}
	const cwd = process.cwd();
	const isPathAbsolute = (p2) => {
		if (process.platform === "win32") return path.win32.isAbsolute(p2);
		else return p2.startsWith("/");
	};
	if (outDir) {
		assertPosixPath$1(outDir);
		assert(isPathAbsolute(outDir), outDir);
	} else {
		if (!cwd) return false;
		outDir = path.posix.join(cwd, "dist");
	}
	const outDirServer = path.posix.join(outDir, "server");
	const outDirServerExists = fs.existsSync(outDirServer);
	if (!outDirServerExists) return false;
	const outFileNameList = [];
	outFileSearch.forEach((outFileNameBase) => {
		outFileNameList.push(...[
			`${outFileNameBase}.mjs`,
			`${outFileNameBase}.js`,
			`${outFileNameBase}.cjs`
		]);
	});
	let outFileFound;
	const getOutFilePath = (outFileName) => path.posix.join(outDirServer, outFileName);
	for (const outFileName of outFileNameList) {
		const outFilePath = getOutFilePath(outFileName);
		assert(isPathAbsolute(outFilePath));
		let outFilePathResolved;
		try {
			outFilePathResolved = await requireResolve(outFilePath, cwd);
		} catch {
			continue;
		}
		assert(outFilePathResolved);
		outFileFound = {
			outFilePath: outFilePathResolved,
			outFileName
		};
	}
	if (!outFileFound) {
		if (tolerateDoesNotExist) return false;
		else {
			assert(outDirServerExists);
			assertUsage(false, `The server production entry is missing. ${usageHintRollupEntryNames}. One of the following is expected to exist: 
${outFileNameList.map((outFileName) => `  ${getOutFilePath(outFileName)}`).join("\n")}`);
		}
	}
	assert(outFileSearch.some((outFileNameBase) => outFileFound.outFileName.startsWith(outFileNameBase)));
	if (isWebpackResolve(outFileFound.outFilePath, cwd)) return false;
	return outFileFound.outFilePath;
}
const wrongUsageNotBuilt = "The server production entry is missing. (Re-)build your app and try again. If you still get this error, then you need to manually import the server production entry, see https://github.com/brillout/vite-plugin-server-entry#manual-import";
async function importServerProductionEntry(args = {}) {
	const autoImporter = await Promise.resolve().then(() => (init_chunk_DzLdHcTH(), chunk_DzLdHcTH_exports));
	debugLogsRuntimeBegin(autoImporter);
	let success = false;
	let requireError;
	let isOutsideOfCwd = null;
	if (autoImporter.status === "SET") {
		isOutsideOfCwd = isServerEntryOutsideOfCwd(autoImporter.paths);
		if (isOutsideOfCwd === false || isOutsideOfCwd === null) try {
			await autoImporter.loadServerEntry();
			success = true;
		} catch (err) {
			if (!isDebug) throw err;
			else requireError = err;
		}
	}
	if (!success) {
		const outFilePath = await crawlOutDir({
			...args,
			outFileSearch: [serverEntryFileNameBase, serverEntryFileNameBaseAlternative]
		});
		if (outFilePath) {
			await import_(outFilePath);
			success = true;
		}
	}
	debugLogsRuntimeEnd({
		success,
		requireError,
		isOutsideOfCwd,
		...args
	});
	if (args.tolerateDoesNotExist) return success;
	else {
		assertUsage(success, wrongUsageNotBuilt);
		return null;
	}
}
function isServerEntryOutsideOfCwd(paths) {
	const cwd = getCwdSafe();
	if (!cwd) return null;
	let serverEntryFilePath = paths.serverEntryFilePathAbsolute;
	if (isWebpackResolve(serverEntryFilePath, cwd)) return null;
	serverEntryFilePath = toPosixPath$1(serverEntryFilePath);
	assertPosixPath$1(cwd);
	return !serverEntryFilePath.startsWith(cwd.endsWith("/") ? cwd : cwd + "/");
}
function getFileExtension(id) {
	id = id.split("?")[0];
	const fileName = slice(id.split("/"), -1, 0)[0];
	if (!fileName) return null;
	const fileExtension = slice(fileName.split("."), -1, 0)[0];
	if (!fileExtension) return null;
	return fileExtension;
}
const query = "extractAssets";
function extractAssetsAddQuery(id) {
	const fileExtension = getFileExtension(id);
	if (!fileExtension || id.includes("virtual:vike:")) return `${id}?${query}`;
	else if (!id.includes("?")) return `${id}?${query}&lang.${fileExtension}`;
	else return id.replace("?", `?${query}&`);
}
function extractAssetsRemoveQuery(id) {
	if (!id.includes("?")) return id;
	const suffix = `?${query}`;
	assert$1(id.endsWith(query));
	return id.slice(0, -1 * suffix.length);
}
function isEnvironmentBuiltIn(environmentName) {
	return environmentName === "server" || environmentName === "client";
}
function isEnvironmentNameValid(environmentName) {
	return environmentName !== "" && !environmentName.includes(":");
}
assertIsNotBrowser();
const convention = "\0";
function removeVirtualFileIdPrefix(id) {
	if (id.startsWith(convention)) id = id.slice(1);
	assert$1(!id.startsWith(convention));
	return id;
}
assertIsNotBrowser();
const virtualFileIdGlobalEntryServer = "virtual:vike:global-entry:server";
const virtualFileIdGlobalEntryClientSR = "virtual:vike:global-entry:client:server-routing";
const virtualFileIdGlobalEntryClientCR = "virtual:vike:global-entry:client:client-routing";
const virtualFileIdPageEntryPrefix = "virtual:vike:page-entry:";
const virtualFileIdGlobalEntryPrefix = "virtual:vike:global-entry:";
function parseVirtualFileId(id) {
	id = removeVirtualFileIdPrefix(id);
	if (!id.startsWith(virtualFileIdGlobalEntryPrefix) && !id.startsWith(virtualFileIdPageEntryPrefix)) return false;
	if (id.includes(virtualFileIdGlobalEntryPrefix)) {
		const isClientRouting = id === virtualFileIdGlobalEntryClientCR;
		return {
			type: "global-entry",
			environmentName: parseGlobalEntryEnvironmentName(id),
			isClientRouting
		};
	}
	if (id.includes(virtualFileIdPageEntryPrefix)) {
		const idOriginal = id;
		id = extractAssetsRemoveQuery(id);
		const isExtractAssets = idOriginal !== id;
		const environmentNameBegin = 24;
		const environmentNameEnd = id.indexOf(":", environmentNameBegin);
		assert$1(environmentNameEnd > environmentNameBegin);
		const environmentName = id.slice(environmentNameBegin, environmentNameEnd);
		const pageId = deserializePageId(id.slice(environmentNameEnd + 1));
		if (environmentName === "client") assert$1(isExtractAssets === false);
		return {
			type: "page-entry",
			environmentName,
			pageId,
			isExtractAssets
		};
	}
	return false;
}
function parseGlobalEntryEnvironmentName(id) {
	if (id === virtualFileIdGlobalEntryServer) return "server";
	if (id === virtualFileIdGlobalEntryClientSR || id === virtualFileIdGlobalEntryClientCR) return "client";
	const environmentName = id.slice(26);
	assert$1(isEnvironmentNameValid(environmentName));
	return environmentName;
}
function generateVirtualFileId(args) {
	if (args.type === "global-entry") {
		const { environmentName, isClientRouting } = args;
		assert$1(isEnvironmentNameValid(environmentName));
		if (environmentName === "client") return isClientRouting ? virtualFileIdGlobalEntryClientCR : virtualFileIdGlobalEntryClientSR;
		assert$1(!isClientRouting);
		if (environmentName === "server") return virtualFileIdGlobalEntryServer;
		return `${virtualFileIdGlobalEntryPrefix}${environmentName}`;
	}
	if (args.type === "page-entry") {
		const { pageId, environmentName } = args;
		const pageIdSerialized = serializePageId(pageId);
		assert$1(isEnvironmentNameValid(environmentName));
		return `${virtualFileIdPageEntryPrefix}${environmentName}:${pageIdSerialized}`;
	}
	assert$1(false);
}
function generateVirtualFileIdAdditionalEnvironment(environmentName) {
	assert$1(!isEnvironmentBuiltIn(environmentName));
	return generateVirtualFileId({
		type: "global-entry",
		environmentName
	});
}
const ROOT = "ROOT";
function serializePageId(pageId) {
	return pageId === "/" ? ROOT : pageId;
}
function deserializePageId(pageId) {
	return pageId === ROOT ? "/" : pageId;
}
function higherFirst(getValue) {
	return (element1, element2) => {
		const val1 = getValue(element1);
		const val2 = getValue(element2);
		if (val1 === val2) return 0;
		return val1 > val2 ? -1 : 1;
	};
}
function lowerFirst(getValue) {
	return (element1, element2) => {
		const val1 = getValue(element1);
		const val2 = getValue(element2);
		if (val1 === val2) return 0;
		return val1 < val2 ? -1 : 1;
	};
}
function makeFirst(getValue) {
	return (element1, element2) => {
		const val1 = getValue(element1);
		const val2 = getValue(element2);
		assert$1([
			true,
			false,
			null
		].includes(val1));
		assert$1([
			true,
			false,
			null
		].includes(val2));
		if (val1 === val2) return 0;
		if (val1 === true || val2 === false) return -1;
		if (val2 === true || val1 === false) return 1;
		assert$1(false);
	};
}
function makeLast(getValue) {
	return makeFirst((element) => {
		const val = getValue(element);
		if (val === null) return null;
		else return !val;
	});
}
function deduceRouteStringFromFilesystemPath(pageId, filesystemRoots) {
	const fsBase = filesystemRoots.filter(({ filesystemRoot }) => pageId.startsWith(filesystemRoot)).sort(higherFirst(({ filesystemRoot }) => filesystemRoot.length))[0];
	let filesystemRoute;
	if (fsBase) {
		const { filesystemRoot, urlRoot } = fsBase;
		const debugInfo = {
			pageId,
			filesystemRoot,
			urlRoot
		};
		assert$1(urlRoot.startsWith("/") && pageId.startsWith("/") && filesystemRoot.startsWith("/"), debugInfo);
		assert$1(pageId.startsWith(filesystemRoot), debugInfo);
		if (filesystemRoot !== "/") {
			assert$1(!filesystemRoot.endsWith("/"), debugInfo);
			filesystemRoute = slice(pageId, filesystemRoot.length, 0);
		} else filesystemRoute = pageId;
		assert$1(filesystemRoute.startsWith("/"), debugInfo);
		filesystemRoute = urlRoot + (urlRoot.endsWith("/") ? "" : "/") + slice(filesystemRoute, 1, 0);
	} else filesystemRoute = pageId;
	assert$1(filesystemRoute.startsWith("/"));
	filesystemRoute = filesystemRoute.split("/").filter((dir) => dir !== "pages" && dir !== "src" && dir !== "index").join("/");
	assert$1(!filesystemRoute.includes(".page."));
	assert$1(!filesystemRoute.endsWith("."));
	if (filesystemRoute.endsWith("/index")) filesystemRoute = slice(filesystemRoute, 0, -6);
	if (filesystemRoute === "") filesystemRoute = "/";
	assert$1(filesystemRoute.startsWith("/"));
	assert$1(!filesystemRoute.endsWith("/") || filesystemRoute === "/");
	return filesystemRoute;
}
async function loadPageRoutes(pageFilesAll, pageConfigs, pageConfigGlobal, allPageIds) {
	await Promise.all(pageFilesAll.filter((p2) => p2.fileType === ".page.route").map((p2) => p2.loadFile?.()));
	return loadPageRoutesSync(pageFilesAll, pageConfigs, pageConfigGlobal, allPageIds);
}
function loadPageRoutesSync(pageFilesAll, pageConfigs, pageConfigGlobal, allPageIds) {
	const { onBeforeRouteHook, filesystemRoots } = getGlobalHooks(pageFilesAll, pageConfigs, pageConfigGlobal);
	return {
		pageRoutes: getPageRoutes(filesystemRoots, pageFilesAll, pageConfigs, allPageIds),
		onBeforeRouteHook
	};
}
function getPageRoutes(filesystemRoots, pageFilesAll, pageConfigs, allPageIds) {
	const pageRoutes = [];
	if (pageConfigs.length > 0) {
		assert$1(filesystemRoots === null);
		const comesFromV1PageConfig = true;
		pageConfigs.filter((p2) => !p2.isErrorPage).forEach((pageConfig) => {
			const pageId = pageConfig.pageId;
			let pageRoute = null;
			{
				const configName = "route";
				const configValue = getConfigValueRuntime(pageConfig, configName);
				if (configValue) {
					const route2 = configValue.value;
					assert$1(configValue.definedAtData);
					const definedAtString = getDefinedAtString(configValue.definedAtData, configName);
					if (typeof route2 === "string") pageRoute = {
						pageId,
						comesFromV1PageConfig,
						routeString: route2,
						routeDefinedAtString: definedAtString,
						routeType: "STRING"
					};
					else {
						const { definedAtData } = configValue;
						assert$1(!isArray(definedAtData) && !definedAtData.definedBy);
						const { filePathToShowToUser } = definedAtData;
						assert$1(filePathToShowToUser);
						assert$1(isCallable$1(route2));
						if (getConfigValueRuntime(pageConfig, "iKnowThePerformanceRisksOfAsyncRouteFunctions", "boolean")) warnDeprecatedAllowKey();
						pageRoute = {
							pageId,
							comesFromV1PageConfig,
							routeFunction: route2,
							routeFunctionFilePath: filePathToShowToUser,
							routeDefinedAtString: definedAtString,
							routeType: "FUNCTION"
						};
					}
				}
			}
			if (!pageRoute) {
				const { routeFilesystem } = pageConfig;
				assert$1(routeFilesystem);
				const { routeString, definedAtLocation } = routeFilesystem;
				assert$1(routeFilesystem.routeString.startsWith("/"));
				pageRoute = {
					pageId,
					routeFilesystemDefinedBy: definedAtLocation,
					comesFromV1PageConfig,
					routeString,
					routeDefinedAtString: null,
					routeType: "FILESYSTEM"
				};
			}
			assert$1(pageRoute);
			pageRoutes.push(pageRoute);
		});
	}
	if (pageConfigs.length === 0) {
		assert$1(filesystemRoots);
		const comesFromV1PageConfig = false;
		allPageIds.filter((pageId) => !isErrorPageId(pageId)).forEach((pageId) => {
			const pageRouteFile = pageFilesAll.find((p2) => p2.pageId === pageId && p2.fileType === ".page.route");
			if (!pageRouteFile || !("default" in pageRouteFile.fileExports)) {
				const routeString = deduceRouteStringFromFilesystemPath(pageId, filesystemRoots);
				assert$1(routeString.startsWith("/"));
				assert$1(!routeString.endsWith("/") || routeString === "/");
				pageRoutes.push({
					pageId,
					comesFromV1PageConfig,
					routeString,
					routeDefinedAtString: null,
					routeFilesystemDefinedBy: `${pageId}.page.*`,
					routeType: "FILESYSTEM"
				});
			} else {
				const { filePath, fileExports } = pageRouteFile;
				assert$1(fileExports.default);
				if (hasProp(fileExports, "default", "string")) {
					const routeString = fileExports.default;
					assertUsage$1(routeString.startsWith("/"), `A Route String should start with a leading slash '/' but ${filePath} has \`export default '${routeString}'\`. Make sure to \`export default '/${routeString}'\` instead.`);
					pageRoutes.push({
						pageId,
						comesFromV1PageConfig,
						routeString,
						routeDefinedAtString: filePath,
						routeType: "STRING"
					});
					return;
				}
				if (hasProp(fileExports, "default", "function")) {
					const routeFunction = fileExports.default;
					if ("iKnowThePerformanceRisksOfAsyncRouteFunctions" in fileExports) warnDeprecatedAllowKey();
					pageRoutes.push({
						pageId,
						comesFromV1PageConfig,
						routeFunction,
						routeFunctionFilePath: filePath,
						routeDefinedAtString: filePath,
						routeType: "FUNCTION"
					});
					return;
				}
				assertUsage$1(false, `The default export of ${filePath} should be a string or a function.`);
			}
		});
	}
	return pageRoutes;
}
function getGlobalHooks(pageFilesAll, pageConfigs, pageConfigGlobal) {
	if (pageConfigs.length > 0) return {
		onBeforeRouteHook: getHookFromPageConfigGlobal(pageConfigGlobal, "onBeforeRoute"),
		filesystemRoots: null
	};
	let onBeforeRouteHook = null;
	const filesystemRoots = [];
	pageFilesAll.filter((p2) => p2.fileType === ".page.route" && p2.isDefaultPageFile).forEach(({ filePath, fileExports }) => {
		assert$1(fileExports);
		if ("onBeforeRoute" in fileExports) {
			assertUsage$1(hasProp(fileExports, "onBeforeRoute", "function"), `\`export { onBeforeRoute }\` of ${filePath} should be a function.`);
			const { onBeforeRoute } = fileExports;
			const hookName = "onBeforeRoute";
			onBeforeRouteHook = {
				hookFilePath: filePath,
				hookFn: onBeforeRoute,
				hookName,
				hookTimeout: getHookTimeoutDefault(hookName)
			};
		}
		if ("filesystemRoutingRoot" in fileExports) {
			assertUsage$1(hasProp(fileExports, "filesystemRoutingRoot", "string"), `\`export { filesystemRoutingRoot }\` of ${filePath} should be a string.`);
			assertUsage$1(hasProp(fileExports, "filesystemRoutingRoot", "string"), `\`export { filesystemRoutingRoot }\` of ${filePath} is \`'${fileExports.filesystemRoutingRoot}'\` but it should start with a leading slash \`/\`.`);
			filesystemRoots.push({
				filesystemRoot: dirname(filePath),
				urlRoot: fileExports.filesystemRoutingRoot
			});
		}
	});
	return {
		onBeforeRouteHook,
		filesystemRoots
	};
}
function dirname(filePath) {
	assert$1(filePath.startsWith("/"));
	assert$1(!filePath.endsWith("/"));
	const dirPath = slice(filePath.split("/"), 0, -1).join("/") || "/";
	assert$1(dirPath.startsWith("/"));
	assert$1(!dirPath.endsWith("/") || dirPath === "/");
	return dirPath;
}
function isNullish(val) {
	return val === null || val === void 0;
}
function isNotNullish(p2) {
	return !isNullish(p2);
}
function assertV1Design(pageConfigs, pageFilesAll) {
	const isOldDesign = pageFilesAll === true || pageFilesAll !== false && pageFilesAll.length > 0;
	if ((pageConfigs === true || pageConfigs !== false && pageConfigs.length > 0) && isOldDesign) {
		const lines = ["Mixing the new V1 design with the old V0.4 design is forbidden."];
		const indent = "- ";
		if (typeof pageConfigs !== "boolean") {
			assert$1(pageConfigs.length > 0);
			const filesV1 = unique(pageConfigs.map((p2) => Object.values(p2.configValueSources).map((sources) => sources.map((c) => c.definedAt).map((definedAt) => definedAt.definedBy ? null : definedAt.filePathAbsoluteUserRootDir).filter(isNotNullish).map((filePathToShowToUser) => indent + filePathToShowToUser))).flat(2));
			lines.push(...["V1 design files:", ...filesV1]);
		}
		if (typeof pageFilesAll !== "boolean") {
			assert$1(pageFilesAll.length > 0);
			const filesOld = pageFilesAll.map((p2) => indent + p2.filePath);
			lines.push(...["Old design files:", ...filesOld]);
		}
		assertUsage$1(false, lines.join("\n"));
	}
	assertWarning(!isOldDesign, "You are using Vike's deprecated design. Update to the new V1 design, see https://vike.dev/migration/v1-design for how to migrate.", { onlyOnce: true });
}
function resolveBase(baseViteOriginal, baseServerUnresolved, baseAssetsUnresolved) {
	if (baseViteOriginal === "/__UNSET__") baseViteOriginal = null;
	{
		const wrongBase = (val) => `should start with ${pc.cyan("/")}, ${pc.cyan("http://")}, or ${pc.cyan("https://")} (it's ${pc.cyan(val)} instead)`;
		assertUsage$1(baseViteOriginal === null || isBaseAssets(baseViteOriginal), `vite.config.js#base ${wrongBase(baseViteOriginal)}`);
		assertUsage$1(baseAssetsUnresolved === null || isBaseAssets(baseAssetsUnresolved), `Config ${pc.cyan("baseAssets")} ${wrongBase(baseAssetsUnresolved)}`);
		assertUsage$1(baseServerUnresolved === null || baseServerUnresolved.startsWith("/"), `Config ${pc.cyan("baseServer")} should start with a leading slash ${pc.cyan("/")} (it's ${pc.cyan(String(baseServerUnresolved))} instead)`);
	}
	if (baseViteOriginal) {
		if (baseViteOriginal.startsWith("http")) baseAssetsUnresolved = baseAssetsUnresolved ?? baseViteOriginal;
		else {
			baseAssetsUnresolved = baseAssetsUnresolved ?? baseViteOriginal;
			baseServerUnresolved = baseServerUnresolved ?? baseViteOriginal;
		}
	}
	const baseServer2 = baseServerUnresolved ?? "/";
	const baseAssets = baseAssetsUnresolved ?? "/";
	assert$1(isBaseAssets(baseAssets));
	assert$1(isBaseServer(baseServer2));
	return {
		baseServer: baseServer2,
		baseAssets
	};
}
function changeEnumerable(obj, prop, enumerable) {
	const descriptor = Object.getOwnPropertyDescriptor(obj, prop);
	Object.defineProperty(obj, prop, {
		...descriptor,
		enumerable
	});
}
function objectMap(obj, mapper) {
	return Object.fromEntries(Object.entries(obj).map(([key, value]) => [key, mapper(value, key)]));
}
const enforceTrue = ["clientRouting"];
function assertExportValues(pageFile) {
	enforceTrue.forEach((exportName) => {
		assert$1(pageFile.fileExports);
		if (!(exportName in pageFile.fileExports)) return;
		const explainer = `The value of \`${exportName}\` is only allowed to be \`true\`.`;
		assertUsage$1(pageFile.fileExports[exportName] !== false, `${pageFile.filePath} has \`export { ${exportName} }\` with the value \`false\` which is prohibited: remove \`export { ${exportName} }\` instead. (${explainer})`);
		assertUsage$1(pageFile.fileExports[exportName] === true, `${pageFile.filePath} has \`export { ${exportName} }\` with a forbidden value. ${explainer}`);
	});
}
const forbiddenDefaultExports = [
	"render",
	"clientRouting",
	"prerender",
	"doNotPrerender"
];
function assertDefaultExports(defaultExportName, filePath) {
	assertUsage$1(!forbiddenDefaultExports.includes(defaultExportName), `${filePath} has \`export default { ${defaultExportName} }\` which is prohibited, use \`export { ${defaultExportName} }\` instead.`);
}
function determinePageIdOld(filePath) {
	const pageSuffix = ".page.";
	const pageId = slice(filePath.split(pageSuffix), 0, -1).join(pageSuffix);
	assert$1(!pageId.includes("\\"));
	return pageId;
}
const extJs = [
	"js",
	"cjs",
	"mjs"
];
const extTs = [
	"ts",
	"cts",
	"mts"
];
const extJsOrTs = [...extJs, ...extTs];
const extJsx = [
	"jsx",
	"cjsx",
	"mjsx"
];
const extTsx = [
	"tsx",
	"ctsx",
	"mtsx"
];
const extJsxOrTsx = [...extJsx, ...extTsx];
const extTemplates = [
	"vue",
	"svelte",
	"marko",
	"md",
	"mdx"
];
const scriptFileExtensionList = [
	...extJsOrTs,
	...extJsxOrTsx,
	...extTemplates
];
function isScriptFile(filePath) {
	return scriptFileExtensionList.some((ext) => filePath.endsWith("." + ext));
}
function isTemplateFile(filePath) {
	return extTemplates.some((ext) => filePath.endsWith("." + ext));
}
const fileTypes = [
	".page",
	".page.server",
	".page.route",
	".page.client",
	".css"
];
function determineFileType(filePath) {
	if (filePath.endsWith(".css")) return ".css";
	assert$1(isScriptFile(filePath), filePath);
	const parts = filePath.split("/").slice(-1)[0].split(".");
	const suffix1 = parts.slice(-3)[0];
	const suffix2 = parts.slice(-2)[0];
	if (suffix2 === "page") return ".page";
	assert$1(suffix1 === "page", filePath);
	if (suffix2 === "server") return ".page.server";
	if (suffix2 === "client") return ".page.client";
	if (suffix2 === "route") return ".page.route";
	assert$1(false, filePath);
}
function getPageFileObject(filePath) {
	const isRelevant = (pageId) => pageFile.pageId === pageId || pageFile.isDefaultPageFile && (isRendererFilePath(pageFile.filePath) || isAncestorDefaultPage(pageId, pageFile.filePath));
	const fileType = determineFileType(filePath);
	const isEnv = (env2) => {
		assert$1(fileType !== ".page.route");
		if (env2 === "CLIENT_ONLY") return fileType === ".page.client" || fileType === ".css";
		if (env2 === "SERVER_ONLY") return fileType === ".page.server";
		if (env2 === "CLIENT_AND_SERVER") return fileType === ".page";
		assert$1(false);
	};
	const pageFile = {
		filePath,
		fileType,
		isEnv,
		isRelevant,
		isDefaultPageFile: isDefaultFilePath(filePath),
		isRendererPageFile: fileType !== ".css" && isDefaultFilePath(filePath) && isRendererFilePath(filePath),
		isErrorPageFile: isErrorPageId(filePath),
		pageId: determinePageIdOld(filePath)
	};
	return pageFile;
}
function isDefaultFilePath(filePath) {
	if (isErrorPageId(filePath)) return false;
	return filePath.includes("/_default");
}
function isRendererFilePath(filePath) {
	return filePath.includes("/renderer/");
}
function isAncestorDefaultPage(pageId, defaultPageFilePath) {
	assert$1(!pageId.endsWith("/"));
	assert$1(!defaultPageFilePath.endsWith("/"));
	assert$1(isDefaultFilePath(defaultPageFilePath));
	const defaultPageDir = slice(defaultPageFilePath.split("/"), 0, -1).filter((filePathSegment) => filePathSegment !== "_default").join("/");
	return pageId.startsWith(defaultPageDir);
}
function parse(str, options = {}) {
	return parseTransform(JSON.parse(str), options);
}
function parseTransform(value, options = {}, path = []) {
	if (typeof value === "string") return reviver(value, options, path);
	if (typeof value === "object" && value !== null) Object.entries(value).forEach(([key, val]) => {
		value[key] = parseTransform(val, options, [...path, key]);
	});
	return value;
}
function reviver(value, options, path) {
	const parser = (str) => parse(str, options);
	{
		const res = options.reviver?.(path, value, parser);
		if (res) {
			if (typeof res.replacement !== "string") return res.replacement;
			else {
				value = res.replacement;
				if (res.resolved) return value;
			}
		}
	}
	for (const { match: match2, deserialize } of types$1) if (match2(value)) return deserialize(value, parser);
	return value;
}
const SIDE_EXPORTS_TOLERATE = ["$$registrations", "_rerender_only"];
const SIDE_EXPORTS_DO_NOT_CHECK = [".md", ".mdx"];
const SIDE_EXPORTS_DO_NOT_CHECK_CONFIG = ["server"];
function assertPlusFileExport(fileExports, filePathToShowToUser, configName) {
	const exportNames = Object.keys(fileExports);
	const isValid = (exportName) => exportName === "default" || exportName === configName;
	const exportNamesValid = exportNames.filter(isValid);
	const exportDefault = pc.code("export default");
	const exportNamed = pc.code(`export { ${configName} }`);
	if (exportNamesValid.length === 0) assertUsage$1(false, `${filePathToShowToUser} should define ${exportNamed} or ${exportDefault}`);
	if (exportNamesValid.length === 2) assertUsage$1(false, `${filePathToShowToUser} is ambiguous: remove ${exportDefault} or ${exportNamed}`);
	assert$1(exportNamesValid.length === 1);
	if (!(SIDE_EXPORTS_DO_NOT_CHECK_CONFIG.includes(configName) || SIDE_EXPORTS_DO_NOT_CHECK.some((ext) => filePathToShowToUser.endsWith(ext)))) exportNames.filter((e) => !isValid(e)).filter((exportName) => !SIDE_EXPORTS_TOLERATE.includes(exportName)).forEach((exportInvalid) => {
		assertWarning(false, `${filePathToShowToUser} unexpected ${pc.cyan(`export { ${exportInvalid} }`)}, see https://vike.dev/no-side-exports`, { onlyOnce: true });
	});
}
function parsePageConfigsSerialized(pageConfigsSerialized, pageConfigGlobalSerialized) {
	const pageConfigs = pageConfigsSerialized.map((pageConfigSerialized) => {
		const configValues = parseConfigValuesSerialized(pageConfigSerialized.configValuesSerialized);
		assertRouteConfigValue(configValues);
		return {
			...pageConfigSerialized,
			configValues
		};
	});
	const pageConfigGlobal = { configValues: {} };
	{
		const configValues = parseConfigValuesSerialized(pageConfigGlobalSerialized.configValuesSerialized);
		Object.assign(pageConfigGlobal.configValues, configValues);
	}
	return {
		pageConfigs,
		pageConfigGlobal
	};
}
function assertRouteConfigValue(configValues) {
	const configName = "route";
	const configValue = configValues[configName];
	if (!configValue) return;
	const { value, definedAtData } = configValue;
	const configValueType = typeof value;
	assert$1(definedAtData);
	const configDefinedAt = getConfigDefinedAt("Config", configName, definedAtData);
	assertUsage$1(configValueType === "string" || isCallable$1(value), `${configDefinedAt} has an invalid type '${configValueType}': it should be a string or a function instead, see https://vike.dev/route`);
}
function parseConfigValuesSerialized(configValuesSerialized) {
	const configValues = {};
	Object.entries(configValuesSerialized).forEach(([configName, configValueSeriliazed]) => {
		let configValue;
		if (configValueSeriliazed.type === "cumulative") {
			const { valueSerialized, ...common } = configValueSeriliazed;
			configValue = {
				value: valueSerialized.map((valueSerializedElement, i) => {
					const { value: value2, sideExports } = parseValueSerialized(valueSerializedElement, configName, () => {
						const definedAtFile = configValueSeriliazed.definedAtData[i];
						assert$1(definedAtFile);
						return definedAtFile;
					});
					addSideExports(sideExports);
					return value2;
				}),
				...common
			};
		} else {
			const { valueSerialized, ...common } = configValueSeriliazed;
			const { value, sideExports } = parseValueSerialized(valueSerialized, configName, () => {
				assert$1(configValueSeriliazed.type !== "computed");
				const { definedAtData } = configValueSeriliazed;
				return Array.isArray(definedAtData) ? definedAtData[0] : definedAtData;
			});
			addSideExports(sideExports);
			configValue = {
				value,
				...common
			};
		}
		configValues[configName] = configValue;
	});
	return configValues;
	function addSideExports(sideExports) {
		sideExports.forEach((sideExport) => {
			const { configName, configValue } = sideExport;
			if (!configValues[configName]) configValues[configName] = configValue;
		});
	}
}
function parseValueSerialized(valueSerialized, configName, getDefinedAtFile) {
	if (valueSerialized.type === "js-serialized") {
		let { value } = valueSerialized;
		value = parseTransform(value);
		return {
			value,
			sideExports: []
		};
	}
	if (valueSerialized.type === "pointer-import") {
		const { value } = valueSerialized;
		return {
			value,
			sideExports: []
		};
	}
	if (valueSerialized.type === "plus-file") {
		const definedAtFile = getDefinedAtFile();
		const { exportValues } = valueSerialized;
		assert$1(!definedAtFile.definedBy);
		assertPlusFileExport(exportValues, definedAtFile.filePathToShowToUser, configName);
		let value;
		let valueWasFound = false;
		const sideExports = [];
		Object.entries(exportValues).forEach(([exportName, exportValue]) => {
			if (!(exportName !== "default" && exportName !== configName)) {
				value = exportValue;
				assert$1(!valueWasFound);
				valueWasFound = true;
			} else sideExports.push({
				configName: exportName,
				configValue: {
					type: "standard",
					value: exportValue,
					definedAtData: {
						filePathToShowToUser: definedAtFile.filePathToShowToUser,
						fileExportPathToShowToUser: [exportName]
					}
				}
			});
		});
		assert$1(valueWasFound);
		return {
			value,
			sideExports
		};
	}
	assert$1(false);
}
function assertVirtualFileExports(moduleExports, test, moduleId) {
	assert$1(moduleExports, typeof moduleExports);
	if (!test(moduleExports)) assert$1(false, {
		moduleExports,
		moduleExportsKeys: getKeys(moduleExports),
		moduleId
	});
}
function getKeys(obj) {
	return [
		...Object.getOwnPropertyNames(obj),
		...Object.getOwnPropertySymbols(obj),
		...Object.keys(obj)
	];
}
function parseVirtualFileExportsGlobalEntry(virtualFileExportsGlobalEntry) {
	assertVirtualFileExports(virtualFileExportsGlobalEntry, (moduleExports) => "pageFilesLazy" in moduleExports);
	assert$1(hasProp(virtualFileExportsGlobalEntry, "pageFilesLazy", "object"));
	assert$1(hasProp(virtualFileExportsGlobalEntry, "pageFilesEager", "object"));
	assert$1(hasProp(virtualFileExportsGlobalEntry, "pageFilesExportNamesLazy", "object"));
	assert$1(hasProp(virtualFileExportsGlobalEntry, "pageFilesExportNamesEager", "object"));
	assert$1(hasProp(virtualFileExportsGlobalEntry.pageFilesLazy, ".page"));
	assert$1(hasProp(virtualFileExportsGlobalEntry.pageFilesLazy, ".page.client") || hasProp(virtualFileExportsGlobalEntry.pageFilesLazy, ".page.server"));
	assert$1(hasProp(virtualFileExportsGlobalEntry, "pageFilesList", "string[]"));
	const { pageConfigs, pageConfigGlobal } = parseGlobalEntryPageConfigs(virtualFileExportsGlobalEntry);
	const environmentEntries = hasProp(virtualFileExportsGlobalEntry, "environmentEntries", "object") ? objectMap(virtualFileExportsGlobalEntry.environmentEntries, (environmentEntry) => environmentEntry === null ? null : parseGlobalEntryPageConfigs(environmentEntry)) : {};
	const pageFilesMap = {};
	parseGlobResult(virtualFileExportsGlobalEntry.pageFilesLazy).forEach(({ filePath, pageFile, globValue }) => {
		pageFile = pageFilesMap[filePath] = pageFilesMap[filePath] ?? pageFile;
		const loadModule = globValue;
		assertLoadModule(loadModule);
		pageFile.loadFile = async () => {
			if (!("fileExports" in pageFile)) {
				pageFile.fileExports = await loadModule();
				assertExportValues(pageFile);
			}
		};
	});
	parseGlobResult(virtualFileExportsGlobalEntry.pageFilesExportNamesLazy).forEach(({ filePath, pageFile, globValue }) => {
		pageFile = pageFilesMap[filePath] = pageFilesMap[filePath] ?? pageFile;
		const loadModule = globValue;
		assertLoadModule(loadModule);
		pageFile.loadExportNames = async () => {
			if (!("exportNames" in pageFile)) {
				const moduleExports = await loadModule();
				assert$1(hasProp(moduleExports, "exportNames", "string[]"), pageFile.filePath);
				pageFile.exportNames = moduleExports.exportNames;
			}
		};
	});
	parseGlobResult(virtualFileExportsGlobalEntry.pageFilesEager).forEach(({ filePath, pageFile, globValue }) => {
		pageFile = pageFilesMap[filePath] = pageFilesMap[filePath] ?? pageFile;
		const moduleExports = globValue;
		assert$1(isObject$1(moduleExports));
		pageFile.fileExports = moduleExports;
	});
	parseGlobResult(virtualFileExportsGlobalEntry.pageFilesExportNamesEager).forEach(({ filePath, pageFile, globValue }) => {
		pageFile = pageFilesMap[filePath] = pageFilesMap[filePath] ?? pageFile;
		const moduleExports = globValue;
		assert$1(isObject$1(moduleExports));
		assert$1(hasProp(moduleExports, "exportNames", "string[]"), pageFile.filePath);
		pageFile.exportNames = moduleExports.exportNames;
	});
	virtualFileExportsGlobalEntry.pageFilesList.forEach((filePath) => {
		pageFilesMap[filePath] = pageFilesMap[filePath] ?? getPageFileObject(filePath);
	});
	const pageFilesAll = Object.values(pageFilesMap);
	pageFilesAll.forEach(({ filePath }) => {
		assert$1(!filePath.includes("\\"));
	});
	return {
		pageFilesAll,
		pageConfigs,
		pageConfigGlobal,
		environmentEntries
	};
}
function parseGlobalEntryPageConfigs(virtualFileExportsGlobalEntry) {
	assert$1(hasProp(virtualFileExportsGlobalEntry, "pageConfigsSerialized"));
	assert$1(hasProp(virtualFileExportsGlobalEntry, "pageConfigGlobalSerialized"));
	const { pageConfigsSerialized, pageConfigGlobalSerialized } = virtualFileExportsGlobalEntry;
	assertPageConfigsSerialized(pageConfigsSerialized);
	assertPageConfigGlobalSerialized(pageConfigGlobalSerialized);
	return parsePageConfigsSerialized(pageConfigsSerialized, pageConfigGlobalSerialized);
}
function parseGlobResult(globObject) {
	const ret = [];
	Object.entries(globObject).forEach(([fileType, globFiles]) => {
		assert$1(fileTypes.includes(fileType));
		assert$1(isObject$1(globFiles));
		Object.entries(globFiles).forEach(([filePath, globValue]) => {
			const pageFile = getPageFileObject(filePath);
			assert$1(pageFile.fileType === fileType);
			ret.push({
				filePath,
				pageFile,
				globValue
			});
		});
	});
	return ret;
}
function assertLoadModule(globValue) {
	assert$1(isCallable$1(globValue));
}
function assertPageConfigsSerialized(pageConfigsSerialized) {
	assert$1(isArray(pageConfigsSerialized));
	pageConfigsSerialized.forEach((pageConfigSerialized) => {
		assert$1(isObject$1(pageConfigSerialized));
		assert$1(hasProp(pageConfigSerialized, "pageId", "string"));
		assert$1(hasProp(pageConfigSerialized, "routeFilesystem"));
		assert$1(hasProp(pageConfigSerialized, "configValuesSerialized"));
	});
}
function assertPageConfigGlobalSerialized(pageConfigGlobalSerialized) {
	assert$1(hasProp(pageConfigGlobalSerialized, "configValuesSerialized"));
}
function objectDefineProperty(obj, prop, { get, ...args }) {
	Object.defineProperty(obj, prop, {
		...args,
		get
	});
}
function resolveGlobalConfigPublicPage(pageConfigGlobalValues, pageConfig, pageConfigValues) {
	const pageConfigPublic = getPublicCopy(resolvePageConfigPublic({
		pageConfigGlobalValues,
		pageConfigValues
	}));
	const page = (() => {
		if (!pageConfig.isErrorPage) {
			const route2 = pageConfigPublic.config.route ?? pageConfig.routeFilesystem.routeString;
			return {
				...pageConfigPublic,
				route: route2
			};
		} else return {
			...pageConfigPublic,
			isErrorPage: true
		};
	})();
	return [pageConfig.pageId, page];
}
function getPublicCopy(configInternal) {
	return {
		config: configInternal.config,
		_source: configInternal.source,
		_sources: configInternal.sources,
		_from: configInternal.from
	};
}
function resolvePageConfigPublic({ pageConfigGlobalValues, pageConfigValues }) {
	return resolveConfigPublic_V1Design({ configValues: {
		...pageConfigGlobalValues,
		...pageConfigValues
	} });
}
function resolvePageContextConfig(pageFiles, pageConfig, pageConfigGlobal) {
	const config = {};
	const configEntries = {};
	const exportsAll = {};
	pageFiles.forEach((pageFile) => {
		getExportValues(pageFile).forEach(({ exportName, exportValue, isFromDefaultExport }) => {
			assert$1(exportName !== "default");
			exportsAll[exportName] = exportsAll[exportName] ?? [];
			exportsAll[exportName].push({
				exportValue,
				exportSource: `${pageFile.filePath} > ${isFromDefaultExport ? `\`export default { ${exportName} }\`` : `\`export { ${exportName} }\``}`,
				filePath: pageFile.filePath,
				_filePath: pageFile.filePath,
				_fileType: pageFile.fileType,
				_isFromDefaultExport: isFromDefaultExport
			});
		});
	});
	let source;
	let sources;
	let from;
	if (pageConfig) {
		const res = resolvePageConfigPublic({
			pageConfigGlobalValues: pageConfigGlobal.configValues,
			pageConfigValues: pageConfig.configValues
		});
		source = res.source;
		sources = res.sources;
		from = res.from;
		Object.assign(config, res.config);
		Object.assign(configEntries, res.configEntries);
		Object.assign(exportsAll, res.exportsAll);
	} else {
		source = {};
		sources = {};
		from = {
			configsStandard: {},
			configsCumulative: {},
			configsComputed: {}
		};
	}
	const pageExports = {};
	const exports = {};
	Object.entries(exportsAll).forEach(([exportName, values]) => {
		values.forEach(({ exportValue, _fileType, _isFromDefaultExport }) => {
			exports[exportName] = exports[exportName] ?? exportValue;
			if (_fileType === ".page" && !_isFromDefaultExport) {
				if (!(exportName in pageExports)) pageExports[exportName] = exportValue;
			}
		});
	});
	assert$1(!("default" in exports));
	assert$1(!("default" in exportsAll));
	const pageContextAddendum = {
		config,
		from,
		source,
		sources,
		configEntries,
		exports,
		exportsAll
	};
	objectDefineProperty(pageContextAddendum, "pageExports", {
		get: () => {
			if (!isBrowser()) assertWarning(false, "pageContext.pageExports is outdated, use pageContext.exports instead", {
				onlyOnce: true,
				showStackTrace: true
			});
			return pageExports;
		},
		enumerable: false,
		configurable: true
	});
	return pageContextAddendum;
}
function resolveGlobalContextConfig(pageConfigs, pageConfigGlobal) {
	return resolveGlobalConfigPublic(pageConfigs, pageConfigGlobal, (c) => c.configValues);
}
function resolveGlobalConfigPublic(pageConfigs, pageConfigGlobal, getConfigValues) {
	const pageConfigGlobalValues = getConfigValues(pageConfigGlobal, true);
	const globalConfigPublicBase = getPublicCopy(resolveConfigPublic_V1Design({ configValues: pageConfigGlobalValues }));
	const pages = Object.fromEntries(pageConfigs.map((pageConfig) => {
		const pageConfigValues = getConfigValues(pageConfig);
		return resolveGlobalConfigPublicPage(pageConfigGlobalValues, pageConfig, pageConfigValues);
	}));
	const globalConfigPublic = {
		...globalConfigPublicBase,
		pages
	};
	return {
		...globalConfigPublic,
		_globalConfigPublic: globalConfigPublic
	};
}
function resolveConfigPublic_V1Design(pageConfig) {
	const config = {};
	const configEntries = {};
	const exportsAll = {};
	const source = {};
	const sources = {};
	const from = {
		configsStandard: {},
		configsCumulative: {},
		configsComputed: {}
	};
	const addSrc = (src, configName) => {
		source[configName] = src;
		sources[configName] ?? (sources[configName] = []);
		sources[configName].push(src);
	};
	const addLegacy = (configName, value, definedAtData) => {
		const configValueFilePathToShowToUser = getConfigValueFilePathToShowToUser(definedAtData);
		const configDefinedAt = getConfigDefinedAtOptional("Config", configName, definedAtData);
		configEntries[configName] = configEntries[configName] ?? [];
		configEntries[configName].push({
			configValue: value,
			configDefinedAt,
			configDefinedByFile: configValueFilePathToShowToUser
		});
		const exportName = configName;
		exportsAll[exportName] = exportsAll[exportName] ?? [];
		exportsAll[exportName].push({
			exportValue: value,
			exportSource: configDefinedAt,
			filePath: configValueFilePathToShowToUser,
			_filePath: configValueFilePathToShowToUser,
			_fileType: null,
			_isFromDefaultExport: null
		});
	};
	Object.entries(pageConfig.configValues).forEach(([configName, configValue]) => {
		const { value } = configValue;
		config[configName] = config[configName] ?? value;
		if (configValue.type === "standard") {
			const src = {
				type: "configsStandard",
				value: configValue.value,
				definedAt: getDefinedAtString(configValue.definedAtData, configName)
			};
			addSrc(src, configName);
			from.configsStandard[configName] = src;
			addLegacy(configName, value, configValue.definedAtData);
		}
		if (configValue.type === "cumulative") {
			const src = {
				type: "configsCumulative",
				definedAt: getDefinedAtString(configValue.definedAtData, configName),
				values: configValue.value.map((value2, i) => {
					const definedAtFile = configValue.definedAtData[i];
					assert$1(definedAtFile);
					const definedAt = getDefinedAtString(definedAtFile, configName);
					addLegacy(configName, value2, definedAtFile);
					return {
						value: value2,
						definedAt
					};
				})
			};
			addSrc(src, configName);
			from.configsCumulative[configName] = src;
		}
		if (configValue.type === "computed") {
			const src = {
				type: "configsComputed",
				definedAt: "Vike",
				value: configValue.value
			};
			addSrc(src, configName);
			from.configsComputed[configName] = src;
			addLegacy(configName, value, configValue.definedAtData);
		}
	});
	return {
		config,
		configEntries,
		exportsAll,
		source,
		sources,
		from
	};
}
function getExportValues(pageFile) {
	const { filePath, fileExports } = pageFile;
	assert$1(fileExports);
	assert$1(isScriptFile(filePath));
	const exportValues = [];
	Object.entries(fileExports).sort(makeLast(([exportName]) => exportName === "default")).forEach(([exportName, exportValue]) => {
		let isFromDefaultExport = exportName === "default";
		if (isFromDefaultExport) {
			if (isTemplateFile(filePath)) exportName = "Page";
			else {
				assertUsage$1(isObject$1(exportValue), `The ${pc.cyan("export default")} of ${filePath} should be an object.`);
				Object.entries(exportValue).forEach(([defaultExportName, defaultExportValue]) => {
					assertDefaultExports(defaultExportName, filePath);
					exportValues.push({
						exportName: defaultExportName,
						exportValue: defaultExportValue,
						isFromDefaultExport
					});
				});
				return;
			}
		}
		exportValues.push({
			exportName,
			exportValue,
			isFromDefaultExport
		});
	});
	exportValues.forEach(({ exportName, isFromDefaultExport }) => {
		assert$1(!(isFromDefaultExport && forbiddenDefaultExports.includes(exportName)));
	});
	return exportValues;
}
async function createGlobalContextShared(virtualFileExportsGlobalEntry, globalObject2, addGlobalContext2, addGlobalContextTmp2, addGlobalContextAsync2) {
	const { previousCreateGlobalContextPromise } = globalObject2;
	const { promise: promise2, resolve } = genPromise({ timeout: null });
	globalObject2.previousCreateGlobalContextPromise = promise2;
	if (previousCreateGlobalContextPromise) {
		assert$1(globalObject2.globalContext);
		await previousCreateGlobalContextPromise;
	}
	try {
		const globalContext = createGlobalContextBase(virtualFileExportsGlobalEntry);
		let isNewGlobalContext;
		if (!globalObject2.globalContext) {
			globalObject2.globalContext = globalContext;
			isNewGlobalContext = false;
		} else isNewGlobalContext = true;
		if (addGlobalContext2 && globalContext._pageConfigs.length > 0) objectAssign(globalContext, addGlobalContext2?.(globalContext));
		else objectAssign(globalContext, await addGlobalContextTmp2?.(globalContext));
		objectAssign(globalContext, await addGlobalContextAsync2?.(globalContext));
		const onCreateGlobalContextHooks = getHooksFromPageConfigGlobalCumulative(globalContext._pageConfigGlobal, "onCreateGlobalContext");
		let hooksCalled = false;
		if (!hooksAreEqual(globalObject2.onCreateGlobalContextHooks ?? [], onCreateGlobalContextHooks)) {
			globalObject2.onCreateGlobalContextHooks = onCreateGlobalContextHooks;
			await execHookGlobal("onCreateGlobalContext", globalContext, getGlobalContextPublicShared);
			hooksCalled = true;
		}
		if (isNewGlobalContext) {
			if (hooksCalled) objectReplace(globalObject2.globalContext, globalContext);
			else objectAssign(globalObject2.globalContext, globalContext, true);
		}
		return globalObject2.globalContext;
	} finally {
		resolve();
	}
}
function createGlobalContextBase(virtualFileExportsGlobalEntry) {
	const { pageFilesAll, pageConfigs, pageConfigGlobal, environmentEntries } = parseVirtualFileExportsGlobalEntry(virtualFileExportsGlobalEntry);
	const globalContext = {
		/**
		* Useful for distinguishing `globalContext` from other objects and narrowing down TypeScript unions.
		*
		* https://vike.dev/globalContext#typescript
		*/
		isGlobalContext: true,
		_isOriginalObject: true,
		_virtualFileExportsGlobalEntry: virtualFileExportsGlobalEntry,
		_pageFilesAll: pageFilesAll,
		_pageConfigs: pageConfigs,
		_pageConfigGlobal: pageConfigGlobal,
		_environmentEntries: environmentEntries,
		_allPageIds: getAllPageIds(pageFilesAll, pageConfigs),
		...resolveGlobalContextConfig(pageConfigs, pageConfigGlobal)
	};
	changeEnumerable(globalContext, "_isOriginalObject", false);
	return globalContext;
}
function getAllPageIds(pageFilesAll, pageConfigs) {
	const allPageIds = unique(pageFilesAll.filter(({ isDefaultPageFile }) => !isDefaultPageFile).map(({ pageId }) => pageId));
	const allPageIds2 = pageConfigs.map((p2) => p2.pageId);
	return [...allPageIds, ...allPageIds2];
}
function hooksAreEqual(hooks1, hooks2) {
	const hooksFn1 = hooks1.map((hook) => hook.hookFn);
	const hooksFn2 = hooks2.map((hook) => hook.hookFn);
	return hooksFn1.every((hook) => hooksFn2.includes(hook)) && hooksFn2.every((hook) => hooksFn1.includes(hook));
}
const globalObject$7 = /* @__PURE__ */ getGlobalObject("server/shared/getVikeConfigError.ts", {
	errorRuntime: false,
	errorBuild: false
});
const debugFileChange = createDebug("vike:file-change");
function setVikeConfigError(val) {
	debugFileChange("setVikeConfigError()", val);
	if ("errorRuntime" in val) globalObject$7.errorRuntime = val.errorRuntime;
	if ("errorBuild" in val) globalObject$7.errorBuild = val.errorBuild;
}
function getVikeConfigError() {
	return globalObject$7.errorBuild || globalObject$7.errorRuntime;
}
function getVikeConfigErrorBuild() {
	return globalObject$7.errorBuild;
}
const globalObject$6 = /* @__PURE__ */ getGlobalObject("api/context.ts", {});
function getVikeApiOperation() {
	return globalObject$6.vikeApiOperation ?? null;
}
const debug$1 = createDebug("vike:globalContext");
const globalObject$5 = /* @__PURE__ */ getGlobalObject("runtime/globalContext.ts", getInitialGlobalObject());
const globalObjectTyped = globalObject$5;
const vikeConfigErrorRecoverMsg = pc.bold(pc.green("Vike config loaded"));
async function getGlobalContextServerInternal() {
	assert$1(globalObject$5.isInitialized);
	assertGlobalContextIsDefined();
	if (!isProd()) await globalObject$5.waitForUserFilesUpdate;
	const { globalContext } = globalObjectTyped;
	assertIsDefined(globalContext);
	return { globalContext };
}
function getGlobalContextServerInternalOptional() {
	const { globalContext } = globalObjectTyped;
	if (!globalContext) return null;
	return globalContext;
}
function assertIsDefined(globalContext) {
	if (!globalContext) {
		debug$1("globalContext", globalContext);
		debug$1("assertIsDefined()", (/* @__PURE__ */ new Error()).stack);
		assert$1(false);
	}
}
function assertGlobalContextIsDefined() {
	assertIsDefined(globalObjectTyped.globalContext);
	assert$1(globalObject$5.globalContext);
}
async function initGlobalContext_renderPage() {
	debug$1("initGlobalContext_renderPage()");
	globalObject$5.isAfterFirstRenderPageCall = true;
	await initGlobalContext();
}
async function initGlobalContext() {
	if (!isProd()) {
		if (isProcessSharedWithVite()) await globalObject$5.viteDevServerPromise;
		else {
			assert$1(isNonRunnableDevProcess());
			await updateUserFiles();
		}
		assert$1(globalObject$5.waitForUserFilesUpdate);
		await globalObject$5.waitForUserFilesUpdate;
	} else await loadProdBuildEntry(false, globalObject$5.viteConfigRuntime?.build.outDir);
	assertGlobalContextIsDefined();
	globalObject$5.isInitialized = true;
}
function assertAssetsManifest(manifest) {
	assert$1(isPlainObject(manifest));
}
async function loadProdBuildEntry(isModuleInit, outDir) {
	debug$1("loadProdBuildEntry()");
	if (globalObject$5.globalContext) {
		debug$1("loadProdBuildEntry() - already done");
		return;
	}
	if (!globalObject$5.prodBuildEntry) {
		debug$1("importServerProductionEntry()");
		await importServerProductionEntry({ outDir });
		if (!globalObject$5.prodBuildEntry) {
			debug$1("globalObject.prodBuildEntryPrevious");
			globalObject$5.prodBuildEntry = globalObject$5.prodBuildEntryPrevious;
		}
		assert$1(globalObject$5.prodBuildEntry);
		assertWarning(globalObject$5.buildInfo?.viteConfigRuntime.vitePluginServerEntry.inject !== true || globalObject$5.isPrerendering, `Run the built server entry (e.g. ${pc.cyan("$ node dist/server/index.mjs")}) instead of the original server entry (e.g. ${pc.cyan("$ ts-node server/index.ts")})`, { onlyOnce: true });
	}
	const { prodBuildEntry } = globalObject$5;
	assertProdBuildEntry(prodBuildEntry);
	globalObject$5.assetsManifest = prodBuildEntry.assetsManifest;
	globalObject$5.buildInfo = prodBuildEntry.buildInfo;
	await createGlobalContext(prodBuildEntry.virtualFileExportsGlobalEntry);
}
function assertProdBuildEntry(prodBuildEntry) {
	assert$1(isObject$1(prodBuildEntry));
	assert$1(hasProp(prodBuildEntry, "virtualFileExportsGlobalEntry", "object"));
	const { virtualFileExportsGlobalEntry } = prodBuildEntry;
	assert$1(hasProp(prodBuildEntry, "assetsManifest", "object"));
	const { assetsManifest } = prodBuildEntry;
	assertAssetsManifest(assetsManifest);
	assert$1(hasProp(prodBuildEntry, "buildInfo", "object"));
	const { buildInfo } = prodBuildEntry;
	assertBuildInfo(buildInfo);
}
function assertBuildInfo(buildInfo) {
	assert$1(isObject$1(buildInfo));
	assert$1(hasProp(buildInfo, "versionAtBuildTime", "string"));
	assertVersionAtBuildTime(buildInfo.versionAtBuildTime);
	assert$1(hasProp(buildInfo, "viteConfigRuntime", "object"));
	assert$1(hasProp(buildInfo.viteConfigRuntime, "_baseViteOriginal", "string"));
	assert$1(hasProp(buildInfo.viteConfigRuntime, "root", "string"));
	assert$1(hasProp(buildInfo.viteConfigRuntime, "build", "object"));
	assert$1(hasProp(buildInfo.viteConfigRuntime.build, "outDir", "string"));
	assert$1(hasProp(buildInfo.viteConfigRuntime, "vitePluginServerEntry", "object"));
	assert$1(hasProp(buildInfo, "usesClientRouter", "boolean"));
}
function assertVersionAtBuildTime(versionAtBuildTime) {
	const versionAtRuntime = PROJECT_VERSION$1;
	const pretty = (version) => pc.bold(`vike@${version}`);
	assertUsage$1(versionAtBuildTime === versionAtRuntime, `Re-build your app (you're using ${pretty(versionAtRuntime)} but your app was built with ${pretty(versionAtBuildTime)})`);
}
async function updateUserFiles() {
	debugUpdate();
	assert$1(!isProd());
	const { viteDevServer } = globalObject$5;
	const isRunnableServer = !!viteDevServer && isRunnableDevServer(viteDevServer);
	const isNonRunnableProcess = isNonRunnableDevProcess();
	if (!isRunnableServer && !isNonRunnableProcess) {
		debugUpdate("=> aborted: not runtime");
		return { success: false };
	}
	const { promise: promise2, resolve } = genPromise();
	globalObject$5.waitForUserFilesUpdate = promise2;
	globalObject$5.waitForUserFilesUpdateResolve ?? (globalObject$5.waitForUserFilesUpdateResolve = []);
	globalObject$5.waitForUserFilesUpdateResolve.push(resolve);
	let hasError = false;
	let virtualFileExportsGlobalEntry;
	let err;
	if (isRunnableServer) {
		assert$1(viteDevServer);
		assert$1(isRunnableDevServer(viteDevServer));
		assert$1(!isNonRunnableProcess);
		try {
			virtualFileExportsGlobalEntry = await viteDevServer.ssrLoadModule(virtualFileIdGlobalEntryServer);
		} catch (err_) {
			hasError = true;
			err = err_;
		}
	} else {
		assert$1(isNonRunnableProcess);
		assert$1(!viteDevServer);
		try {
			virtualFileExportsGlobalEntry = await __VIKE__DYNAMIC_IMPORT("virtual:vike:global-entry:server");
		} catch (err_) {
			hasError = true;
			err = err_;
		}
	}
	if (isOutdated2()) return { success: false };
	if (hasError) return onError(err);
	virtualFileExportsGlobalEntry = virtualFileExportsGlobalEntry.default || virtualFileExportsGlobalEntry;
	if (getVikeConfigErrorBuild()) {
		debugUpdate("=> aborted: build error");
		return { success: false };
	}
	try {
		await createGlobalContext(virtualFileExportsGlobalEntry);
	} catch (err_) {
		hasError = true;
		err = err_;
	}
	if (isOutdated2()) return { success: false };
	if (hasError) return onError(err);
	return onSuccess();
	function onSuccess() {
		debugUpdate("=> onSuccess()");
		if (globalObject$5.vikeConfigHasRuntimeError) {
			assert$1(logRuntimeInfo);
			logRuntimeInfo(vikeConfigErrorRecoverMsg, null, "error-resolve");
		}
		globalObject$5.vikeConfigHasRuntimeError = false;
		setVikeConfigError({ errorRuntime: false });
		globalObject$5.waitForUserFilesUpdateResolve.forEach((resolve2) => resolve2());
		globalObject$5.waitForUserFilesUpdateResolve = [];
		resolve();
		return { success: true };
	}
	function onError(err2) {
		debugUpdate("=> onError()");
		if (!hasAlreadyLogged(err2)) logRuntimeError(err2, null);
		setVikeConfigError({ errorRuntime: { err: err2 } });
		globalObject$5.vikeConfigHasRuntimeError = true;
		return { success: false };
	}
	function isOutdated2() {
		const yes = globalObject$5.waitForUserFilesUpdate !== promise2 || viteDevServer !== globalObject$5.viteDevServer;
		if (yes) debugUpdate("=> aborted: isOutdated");
		return yes;
	}
	function debugUpdate(...args) {
		debug$1("updateUserFiles()", ...args);
		debugFileChange("updateUserFiles()", ...args);
	}
}
async function createGlobalContext(virtualFileExportsGlobalEntry) {
	debug$1("createGlobalContext()");
	assert$1(!getVikeConfigErrorBuild());
	const globalContextPromise = createGlobalContextShared(virtualFileExportsGlobalEntry, globalObject$5, addGlobalContext, addGlobalContextTmp, addGlobalContextAsync);
	debug$1("createGlobalContext() - done [sync]");
	const globalContextIsSetEarly = !!globalObject$5.globalContext;
	assertWarning(globalContextIsSetEarly, "globalContext isn't set early", { onlyOnce: false });
	const globalContext = await globalContextPromise;
	debug$1("createGlobalContext() - done [async]");
	assert$1(globalContextIsSetEarly);
	assert$1(globalObject$5.globalContext);
	assertV1Design(globalContext._pageConfigs.length > 0, globalContext._pageFilesAll);
	assertGlobalContextIsDefined();
	onSetupRuntime();
	objectAssign(globalContext, { prerenderContext: globalObject$5.prerenderContextPublic });
	return globalContext;
}
async function addGlobalContextTmp(globalContext) {
	debug$1("addGlobalContextTmp()");
	const { pageRoutes, onBeforeRouteHook } = await loadPageRoutes(globalContext._pageFilesAll, globalContext._pageConfigs, globalContext._pageConfigGlobal, globalContext._allPageIds);
	return addGlobalContextCommon(globalContext, pageRoutes, onBeforeRouteHook);
}
function addGlobalContext(globalContext) {
	debug$1("addGlobalContext()");
	const { pageRoutes, onBeforeRouteHook } = loadPageRoutesSync(globalContext._pageFilesAll, globalContext._pageConfigs, globalContext._pageConfigGlobal, globalContext._allPageIds);
	return addGlobalContextCommon(globalContext, pageRoutes, onBeforeRouteHook);
}
function addGlobalContextCommon(globalContext, pageRoutes, onBeforeRouteHook) {
	const globalContextBase = {
		isClientSide: false,
		_pageRoutes: pageRoutes,
		_onBeforeRouteHook: onBeforeRouteHook
	};
	const { viteDevServer, viteConfig, isPrerendering } = globalObject$5;
	if (!isProd()) {
		assert$1(globalContext);
		assert$1(!isPrerendering);
		const globalContextDev = {
			...globalContextBase,
			_isProduction: false,
			_isPrerendering: false,
			assetsManifest: null,
			_viteDevServer: viteDevServer,
			devMiddleware: viteDevServer?.middlewares ?? null,
			viteConfig
		};
		addDevMiddlewareWarning(globalContextDev, viteDevServer);
		return globalContextDev;
	} else {
		assert$1(globalObject$5.prodBuildEntry);
		assert$1(globalContext);
		const { buildInfo, assetsManifest } = globalObject$5;
		assert$1(buildInfo);
		assert$1(assetsManifest);
		const globalContextBase2 = {
			...globalContextBase,
			_isProduction: true,
			assetsManifest,
			_viteDevServer: null,
			devMiddleware: null,
			_usesClientRouter: buildInfo.usesClientRouter
		};
		if (isPrerendering) {
			assert$1(viteConfig);
			return {
				...globalContextBase2,
				_isPrerendering: true,
				viteConfig
			};
		} else return {
			...globalContextBase2,
			_isPrerendering: false,
			viteConfig: null
		};
	}
}
function addDevMiddlewareWarning(globalContext, viteDevServer) {
	if (!viteDevServer) return;
	const getMiddlewareMode = () => viteDevServer.config.server.middlewareMode;
	Object.defineProperty(globalContext, "devMiddleware", {
		get() {
			const middlewareMode = getMiddlewareMode();
			if (!middlewareMode) assertWarning(false, `You don't need ${pc.cyan("globalContext.devMiddleware")} because the development middleware is already installed (Vite's ${pc.cyan("config.server.middlewareMode")} is ${pc.cyan(JSON.stringify(middlewareMode))}) — installing the development middleware twice might hang the server`, { onlyOnce: true });
			return viteDevServer.middlewares;
		},
		enumerable: getMiddlewareMode() ? true : false,
		configurable: true
	});
}
async function addGlobalContextAsync(globalContext) {
	debug$1("addGlobalContextAsync()");
	let { viteConfigRuntime, buildInfo } = globalObject$5;
	if (!viteConfigRuntime) {
		if (buildInfo) viteConfigRuntime = buildInfo.viteConfigRuntime;
		else {
			assert$1(!isProcessSharedWithVite());
			assert$1(!isProd());
			assert$1(isNonRunnableDevProcess());
			viteConfigRuntime = await getViteRPC().getViteConfigRuntimeRPC();
		}
	}
	assert$1(viteConfigRuntime);
	const { baseServer: baseServer2, baseAssets } = resolveBaseRuntime(viteConfigRuntime, globalContext.config);
	return {
		viteConfigRuntime,
		baseServer: baseServer2,
		baseAssets,
		/**
		* Every `+middleware` from Vike extensions, as well as Vike's built-in handler that renders pages.
		*
		* https://vike.dev/globalContext#middlewares
		*/
		middlewares: getMiddlewares_globalContext(globalContext, baseServer2)
	};
}
function getInitialGlobalObject() {
	debug$1("getInitialGlobalObject()");
	const { promise: viteDevServerPromise, resolve: viteDevServerPromiseResolve } = genPromise();
	return {
		viteDevServerPromise,
		viteDevServerPromiseResolve
	};
}
function resolveBaseRuntime(viteConfigRuntime, config) {
	return resolveBase(viteConfigRuntime._baseViteOriginal, config.baseServer ?? null, config.baseAssets ?? null);
}
function isProcessSharedWithVite() {
	const yes = globalThis.__VIKE__IS_PROCESS_SHARED_WITH_VITE ?? false;
	if (yes) assert$1(!isNonRunnableDevProcess());
	return yes;
}
function isRunnableDevServer(viteDevServer) {
	assert$1(!isNonRunnableDevProcess());
	return !viteDevServer.environments || isRunnableDevEnvironment(viteDevServer.environments.ssr);
}
function isProd() {
	const isProduction = isProdOptional();
	if (isProduction === null) {
		if (globalObject$5.isAfterFirstRenderPageCall) return true;
		else assert$1(false);
	}
	return isProduction;
}
function isProdOptional() {
	const vikeApiOperation = getVikeApiOperation()?.operation ?? null;
	const yes1 = !!globalObject$5.prodBuildEntry;
	const yes2 = globalObject$5.isPrerendering === true;
	const yes3 = !!vikeApiOperation && vikeApiOperation !== "dev";
	const yes4 = globalObject$5.isProductionAccordingToVite === true;
	const yes5 = globalObject$5.isProductionAccordingToUser === true;
	const yes6 = globalObject$5.isProductionAccordingToPhotonVercel === true;
	const yes7 = true;
	const yes = yes1 || yes2 || yes3 || yes4 || yes5 || yes6 || yes7;
	const no1 = !!globalObject$5.viteDevServer;
	const no2 = vikeApiOperation === "dev";
	const no3 = globalObject$5.isProductionAccordingToVite === false;
	const no4 = globalObject$5.isProductionAccordingToUser === false;
	const no5 = isNonRunnableDevProcess();
	const no6 = false;
	const no = no1 || no2 || no3 || no4 || no5 || no6;
	const debug2 = {
		yes1,
		yes2,
		yes3,
		yes4,
		yes5,
		yes6,
		yes7,
		no1,
		no2,
		no3,
		no4,
		no5,
		no6
	};
	assert$1(typeof yes === "boolean", debug2);
	assert$1(typeof no === "boolean", debug2);
	assert$1(no === false, debug2);
	return true;
}
const globalObject$4 = /* @__PURE__ */ getGlobalObject("renderPageServer/execHookOnError.ts", { seen: /* @__PURE__ */ new WeakSet() });
function execHookOnError(err, pageContext) {
	if (isObject$1(err)) {
		if (globalObject$4.seen.has(err)) return;
		globalObject$4.seen.add(err);
	}
	const globalContext = getGlobalContextServerInternalOptional();
	if (!globalContext) return;
	assert$1(pageContext === null || "_globalContext" in pageContext);
	const hooks = getHooksFromPageConfigGlobalCumulative(globalContext._pageConfigGlobal, "onError");
	for (const hook of hooks) try {
		const { hookReturn } = execHookSingleSync(hook, globalContext, pageContext, getPageContextPublicServer, (pageContextPublic) => hook.hookFn(err, pageContextPublic));
		if (hookReturn instanceof Promise) hookReturn.catch((hookErr) => console.error(hookErr));
	} catch (hookErr) {
		console.error(hookErr);
	}
}
function formatHintLog(msg) {
	assert$1(msg.length > 0);
	const msgLength = stripAnsi(msg).length;
	const sep = "─".repeat(msgLength);
	return `${`┌─${sep}─┐
`}${`│ ${msg} │
`}${`└─${sep}─┘`}`;
}
assertIsNotBrowser();
function shallowClone(obj) {
	if (!isObject$1(obj)) return obj;
	const clone = Object.create(Object.getPrototypeOf(obj));
	Object.defineProperties(clone, Object.getOwnPropertyDescriptors(obj));
	const keysSeen = /* @__PURE__ */ new Set();
	for (let source = obj; source && source !== Object.prototype; source = Object.getPrototypeOf(source)) for (const key of Reflect.ownKeys(source)) {
		if (keysSeen.has(key)) continue;
		keysSeen.add(key);
		if (!Object.getOwnPropertyDescriptor(source, key).get) continue;
		try {
			Object.defineProperty(clone, key, {
				value: Reflect.get(obj, key),
				writable: true,
				configurable: true
			});
		} catch {}
	}
	return clone;
}
function objectKeys(obj) {
	return Object.keys(obj);
}
assertIsNotBrowser();
function getBetterError(err, modifications) {
	const errOriginal = shallowClone(err);
	let errBetter;
	if (!isObject$1(err)) {
		warnMalformed(errOriginal);
		errBetter = new Error(String(err));
	} else errBetter = err;
	if (!errBetter.message) set(errBetter, "message", "");
	if (!errBetter.stack) {
		warnMalformed(errOriginal);
		set(errBetter, "stack", new Error(errBetter.message).stack);
	}
	const { message: modsMessage, ...mods } = modifications;
	for (const prop of objectKeys(mods)) set(errBetter, prop, mods[prop]);
	if (typeof modsMessage === "string") {
		const messagePrev = errBetter.message;
		const messageNext = modsMessage;
		set(errBetter, "message", messageNext);
		const messagePrevIdx = errBetter.stack.indexOf(messagePrev);
		if (messagePrevIdx >= 0) {
			const stack = errBetter.stack.slice(messagePrevIdx + messagePrev.length);
			set(errBetter, "stack", messageNext + stack);
		} else warnMalformed(errOriginal);
	} else {
		if (modsMessage?.append) {
			const messagePrev = errBetter.message;
			const messageNext = errBetter.message + modsMessage.append;
			set(errBetter, "message", messageNext);
			set(errBetter, "stack", errBetter.stack.replace(messagePrev, messageNext));
		}
		if (modsMessage?.prepend) {
			const { prepend } = modsMessage;
			set(errBetter, "message", prepend + errBetter.message);
			set(errBetter, "stack", prepend + errBetter.stack);
		}
	}
	objectAssign(errBetter, { getOriginalError: () => errOriginal?.getOriginalError?.() ?? errOriginal });
	return errBetter;
}
function set(err, prop, value) {
	try {
		err[prop] = value;
	} catch {
		Object.defineProperty(err, prop, {
			value,
			writable: true,
			configurable: true,
			enumerable: false
		});
	}
}
function warnMalformed(errOriginal) {
	console.warn("Malformed error: ", errOriginal);
}
const hintDefault = "The error could be a CJS/ESM issue, see https://vike.dev/broken-npm-package";
const hintLinkPrefix = "To fix this error, see ";
const errorsMisc = [
	{
		errMsg: "window is not defined",
		link: "https://vike.dev/hints#window-is-not-defined",
		mustMentionNodeModules: false
	},
	{
		errMsg: "jsxDEV is not a function",
		link: "https://github.com/vikejs/vike/issues/1469#issuecomment-1919518096",
		mustMentionNodeModules: false
	},
	{
		errMsg: "assets.json",
		link: "https://vike.dev/getGlobalContext",
		mustMentionNodeModules: false
	},
	{
		errMsg: "ERR_UNKNOWN_FILE_EXTENSION",
		link: "https://vike.dev/broken-npm-package#err-unknown-file-extension"
	}
];
const reactInvalidEelement = "https://vike.dev/broken-npm-package#react-invalid-component";
const errorsReact = [
	{
		errMsg: "Element type is invalid: expected a string (for built-in components) or a class/function (for composite components)",
		link: reactInvalidEelement,
		mustMentionNodeModules: false
	},
	{
		errMsg: "Objects are not valid as a React child",
		link: reactInvalidEelement,
		mustMentionNodeModules: false
	},
	{ errMsg: "Cannot read properties of null (reading 'useContext')" }
];
const errorsCjsEsm_withPreciseLink = [{
	errMsg: /Named export.*not found/i,
	link: "https://vike.dev/broken-npm-package#named-export-not-found",
	mustMentionNodeModules: false
}];
const errorsCjsEsm = [
	{ errMsg: "ERR_UNSUPPORTED_DIR_IMPORT" },
	{ errMsg: "ERR_REQUIRE_ESM" },
	{ errMsg: "Must use import" },
	{ errMsg: /Cannot find \S+ '(\S+)' imported from (\S+)/ },
	{ errMsg: "ERR_UNKNOWN_FILE_EXTENSION" },
	{ errMsg: /Unknown file extension "\S+" for (\S+)/ },
	{
		errMsg: "Cannot use import statement",
		mustMentionNodeModules: false
	},
	{ errMsg: "is not exported" },
	{ errMsg: "Cannot read properties of undefined" },
	{ errMsg: ".default is not" },
	{ errMsg: "require is not a function" },
	{ errMsg: "exports is not defined" },
	{ errMsg: "module is not defined" },
	{ errMsg: "not defined in ES" },
	{ errMsg: "Unexpected token 'export'" },
	{ errMsg: "Failed to resolve entry for package" }
];
function addErrorHint(error) {
	const hint = getErrorHint(error);
	if (!hint) return error;
	return getBetterError(error, { message: { append: `
${(hint === hintDefault ? pc.gray : pc.bold)(formatHintLog(hint))}` } });
}
function getErrorHint(error) {
	{
		const knownErr = isKnownError(error);
		if (knownErr) {
			if (knownErr.link) return `${hintLinkPrefix}${knownErr.link}`;
			else return hintDefault;
		}
	}
	return null;
}
function isKnownError(error) {
	const anywhere = getAnywhere(error);
	const knownErr = [
		...errorsMisc,
		...errorsReact,
		...errorsCjsEsm_withPreciseLink,
		...errorsCjsEsm
	].find((knownError) => {
		if (!includesLowercase(anywhere, knownError.errMsg)) return false;
		if (knownError.mustMentionNodeModules !== false && !includesLowercase(anywhere, "node_modules")) return false;
		return true;
	});
	if (!knownErr) return false;
	return knownErr;
}
function includesLowercase(str, substr) {
	if (substr instanceof RegExp) {
		let { flags: flags2 } = substr;
		if (!flags2.includes("i")) flags2 += "i";
		return new RegExp(substr.source, flags2).test(str);
	}
	if (typeof substr === "string") return str.toLowerCase().includes(substr.toLowerCase());
	assert$1(false);
}
function getAnywhere(error) {
	return [
		getErrCode(error),
		getErrMessage(error),
		getErrStack(error)
	].filter(Boolean).join("\n");
}
function getErrMessage(err) {
	if (!isObject$1(err)) return null;
	if (!err.message) return null;
	if (typeof err.message !== "string") return null;
	return err.message;
}
function getErrCode(err) {
	if (!isObject$1(err)) return null;
	if (!err.code) return null;
	if (typeof err.code !== "string") return null;
	return err.code;
}
function getErrStack(err) {
	if (!isObject$1(err)) return null;
	if (!err.stack) return null;
	if (typeof err.stack !== "string") return null;
	return err.stack;
}
function truncateString(str, lenMax) {
	const lenMaxReal = lenMax - 3;
	assert$1(lenMaxReal >= 1);
	if (str.length < lenMax) return str;
	else {
		str = str.substring(0, lenMaxReal);
		const ellipsis = pc.dim("...");
		str = str + ellipsis;
		return str;
	}
}
const stamp$1 = "_isAbortError";
function isAbortError(thing) {
	return typeof thing === "object" && thing !== null && stamp$1 in thing;
}
function logAbort(err, isProduction, pageContext) {
	if (isProduction) return;
	const urlCurrent = pageContext._urlRewrite ?? pageContext.urlOriginal;
	assert$1(urlCurrent);
	const abortCall = err._pageContextAbort._abortCall;
	assert$1(abortCall);
	const hookLoc = isUserHookError(err);
	let thrownBy = "";
	if (hookLoc) thrownBy = ` by ${pc.cyan(`${hookLoc.hookName}()`)} hook defined at ${hookLoc.hookFilePath}`;
	assertInfo(false, `${pc.cyan(abortCall)} thrown${thrownBy} while rendering ${pc.cyan(urlCurrent)}`, { onlyOnce: false });
}
function getPageContextAddendumAbort(pageContextsAborted) {
	const pageContextAbortedLast = pageContextsAborted.at(-1);
	if (!pageContextAbortedLast) return null;
	const pageContextAbort = pageContextAbortedLast._pageContextAbort;
	assert$1(pageContextAbort);
	return pageContextAbort;
}
function addNewPageContextAborted(pageContextsAborted, pageContext, pageContextAbort, getPageContextPublic) {
	objectAssign(pageContext, { _pageContextAbort: pageContextAbort });
	pageContextsAborted.push(getPageContextPublic(pageContext));
	assertNoInfiniteAbortLoop(pageContextsAborted);
}
function assertNoInfiniteAbortLoop(pageContextsAborted) {
	if (pageContextsAborted.length < 10) return;
	const loop = pageContextsAborted.map((pageContext) => {
		return pageContext._pageContextAbort._abortCall;
	});
	if (unique(loop).length === loop.length) return;
	assertUsage$1(false, `Infinite loop: ${loop.join(" => ")}`);
}
function isAbortSignalError(err, abortSignal) {
	if (!abortSignal?.aborted) return false;
	return err === abortSignal.reason || isObject$1(err) && err.name === "AbortError";
}
const globalObject$3 = /* @__PURE__ */ getGlobalObject("server/runtime/logErrorServer.ts", { wasAlreadyLogged: /* @__PURE__ */ new WeakSet() });
function logErrorServer(err, pageContext) {
	if (isAbortOrSignalError(err, pageContext?.abortSignal)) return;
	if (hasAlreadyLogged(err)) return;
	warnIfErrorIsNotObject(err);
	const errBetter = addErrorHint(err);
	execHookOnError(errBetter, pageContext);
	const errPrinted = getStackOrMessage(isDebugError() ? getOriginalError(errBetter) : errBetter);
	console.error(hasRed(errPrinted) ? errPrinted : pc.red(errPrinted));
	setAlreadyLogged(err);
}
function getOriginalError(err) {
	return err?.getOriginalError?.() ?? err;
}
function getStackOrMessage(err) {
	if (!isObject$1(err) || !err.stack) return String(err);
	if (err.hideStack) return err.message;
	return err.stack;
}
function warnIfErrorIsNotObject(err) {
	if (!isObject$1(err)) {
		console.warn("[vike] The thrown value is:");
		console.warn(err);
		assertWarning(false, `One of your hooks threw an error ${pc.cyan("throw someValue")} but ${pc.cyan("someValue")} isn't an object (it's ${pc.cyan(`typeof someValue === ${typeof err}`)} instead). Make sure thrown values are always wrapped with ${pc.cyan("new Error()")}, in other words: ${pc.cyan("throw someValue")} should be replaced with ${pc.cyan("throw new Error(someValue)")}. The thrown value is printed above.`, { onlyOnce: false });
	}
}
function hasAlreadyLogged(err) {
	if (!isObject$1(err)) return false;
	return globalObject$3.wasAlreadyLogged.has(err);
}
function setAlreadyLogged(err) {
	if (!isObject$1(err)) return;
	globalObject$3.wasAlreadyLogged.add(err);
}
function isAbortOrSignalError(err, abortSignal) {
	if (isDebugError()) return false;
	if (isAbortError(err)) return true;
	if (isAbortSignalError(err, abortSignal)) return true;
	return false;
}
function loggRuntimeErrorProd(err, pageContext) {
	assertPageContext_logRuntime(pageContext);
	logErrorServer(err, pageContext);
}
let logRuntimeError;
let logRuntimeInfo = null;
logRuntimeError = logRuntimeError ?? loggRuntimeErrorProd;
function assertPageContext_logRuntime(pageContext) {
	assert$1(pageContext === null || typeof pageContext._requestId === "number");
}
function pumpStreamedValues(pageContext, streamedValues, write, { failFast }) {
	const cancels = /* @__PURE__ */ new Set();
	let pending = 0;
	let isEnded = false;
	const { promise: done, resolve, reject } = genPromise({ timeout: null });
	const end = (settle) => {
		if (isEnded) return;
		isEnded = true;
		cancels.forEach((cancel) => cancel());
		settle();
	};
	const start = (streamedValue) => {
		pending++;
		send(streamedValue).then(() => {
			if (--pending === 0) end(resolve);
		}, (err) => end(() => reject(err)));
	};
	const writeLine = (line) => {
		const { replacer, streamedValues: streamedValues2 } = getReplacer(pageContext);
		write(serializeLine(line, replacer));
		streamedValues2.forEach(start);
	};
	const send = async ({ id: s, type, value }) => {
		let cancel = () => {};
		try {
			const reader = type.read(value);
			cancel = () => void Promise.resolve(reader.cancel()).catch(() => {});
			cancels.add(cancel);
			while (true) {
				const result = await reader.next();
				if (isEnded) return;
				const { line, isLast } = reader.toLine(result);
				writeLine({
					s,
					...line
				});
				if (isLast) return;
			}
		} catch (err) {
			if (isEnded) return;
			cancel();
			if (failFast) throw err;
			logRuntimeError(err, pageContext);
			writeLine({
				s,
				error: true
			});
		} finally {
			cancels.delete(cancel);
		}
	};
	streamedValues.forEach(start);
	return {
		done,
		cancel: () => end(resolve)
	};
}
function serializePageContextHtml(pageContext, streamFromReactStreamingPackage) {
	const { pageContextSerialized, streamedValues } = getPageContextClientSerialized(pageContext, true);
	if (streamedValues.length === 0) return pageContextSerialized;
	assert$1(!pageContext._streamedValuesHtml);
	const { isPrerendering } = pageContext;
	const write = (line) => {
		streamedValuesHtml.lines?.push(line);
		const script = getScript(line, pageContext);
		if (streamedValuesHtml.writeHtml) streamedValuesHtml.writeHtml(script);
		else if (streamFromReactStreamingPackage && !streamFromReactStreamingPackage.hasStreamEnded()) streamFromReactStreamingPackage.injectToStream(script, { flush: true });
		else streamedValuesHtml.pending.push(script);
	};
	const streamedValuesHtml = {
		...pumpStreamedValues(pageContext, streamedValues, write, { failFast: isPrerendering }),
		pending: [],
		writeHtml: null,
		lines: isPrerendering ? [] : null
	};
	streamedValuesHtml.done.catch(() => {});
	pageContext._streamedValuesHtml = streamedValuesHtml;
	return `[${pageContextSerialized}]`;
}
async function getStreamedValuesHtml(pageContext) {
	const streamedValuesHtml = pageContext._streamedValuesHtml;
	if (!streamedValuesHtml) return null;
	await streamedValuesHtml.done.catch(() => {});
	return streamedValuesHtml.pending.join("");
}
async function writeStreamedValuesHtmlAtStreamEnd(pageContext, htmlEnd, writeHtml) {
	const streamedValuesHtml = pageContext._streamedValuesHtml;
	if (!streamedValuesHtml) return htmlEnd;
	let i = htmlEnd.lastIndexOf("</body>");
	if (i === -1) i = htmlEnd.length;
	writeHtml(htmlEnd.slice(0, i) + streamedValuesHtml.pending.join(""));
	streamedValuesHtml.writeHtml = writeHtml;
	await streamedValuesHtml.done.catch(() => {});
	return htmlEnd.slice(i);
}
function cancelStreamedValuesHtml(pageContext) {
	pageContext._streamedValuesHtml?.cancel();
}
function getScript(line, pageContext) {
	const literal = JSON.stringify(line).replaceAll("<", "\\u003c").replaceAll("/", "\\/");
	return `<script${inferNonceAttr(pageContext)}>(self.__vike_streamed=self.__vike_streamed||[]).push(${literal})<\/script>`;
}
const stamp = "__injectFilterEntry";
async function getHtmlTags(pageContext, streamFromReactStreamingPackage, injectFilter, pageAssets, viteDevScript, isStream2) {
	assert$1([true, false].includes(pageContext._isHtmlOnly));
	const isHtmlOnly = pageContext._isHtmlOnly;
	const { _isProduction: isProduction } = pageContext._globalContext;
	const injectScriptsAt = getInjectScriptsAt(pageContext.pageId, pageContext._globalContext._pageConfigs);
	const injectFilterEntries = [];
	pageAssets.filter((asset) => {
		if (asset.isEntry && asset.assetType === "script") return false;
		return true;
	}).forEach((asset) => {
		const inject = (() => {
			if (!isProduction) return "HTML_BEGIN";
			if (asset.assetType === "style") return "HTML_BEGIN";
			if (asset.assetType === "font") return !isFontFallback(asset, injectFilterEntries) ? "HTML_BEGIN" : false;
			if (asset.assetType === "script") {
				if (isHtmlOnly) return false;
				return "HTML_END";
			}
			return false;
		})();
		const entry = {
			...asset,
			inject,
			[stamp]: true
		};
		injectFilterEntries.push(entry);
	});
	assertInjectFilterEntries(injectFilterEntries);
	if (injectFilter && isProduction) {
		Object.seal(injectFilterEntries);
		Object.values(injectFilterEntries).forEach((entry) => freezePartial(entry, { inject: (val) => val === false || val === "HTML_BEGIN" || val === "HTML_END" }));
		assertUsage$1(injectFilter(injectFilterEntries) === void 0, `injectFilter() should return ${pc.cyan("undefined")}, see https://vike.dev/injectFilter`);
		assertInjectFilterUsage(injectFilterEntries);
	}
	const htmlTags = [];
	injectFilterEntries.filter((asset) => asset.assetType !== "script" && asset.inject).forEach((asset) => {
		if (!asset.inject) return;
		const htmlTag = asset.isEntry ? inferAssetTag(asset, pageContext) : inferPreloadTag(asset);
		htmlTags.push({
			htmlTag,
			position: asset.inject
		});
	});
	const positionJavaScriptDefault = "HTML_END";
	const positionJavaScriptEntry = (() => {
		if (injectScriptsAt !== null) {
			if (pageContext._pageContextPromise) assertWarning(injectScriptsAt === "HTML_END" || !isStream2, `You're setting injectScriptsAt to ${pc.code(JSON.stringify(injectScriptsAt))} while using HTML streaming with a pageContext promise (https://vike.dev/streaming#initial-data-after-stream-end) which is contradictory: the pageContext promise is skipped.`, { onlyOnce: true });
			if (injectScriptsAt === "HTML_STREAM" && !isStream2) return positionJavaScriptDefault;
			return injectScriptsAt;
		}
		if (pageContext._pageContextPromise) return positionJavaScriptDefault;
		if (streamFromReactStreamingPackage && !streamFromReactStreamingPackage.hasStreamEnded()) return "HTML_STREAM";
		return positionJavaScriptDefault;
	})();
	if (pageContext._pageContextPromise && streamFromReactStreamingPackage) assertWarning(false, "We recommend against using HTML streaming and a pageContext promise (https://vike.dev/streaming#initial-data-after-stream-end) at the same time, because progressive hydration (https://vike.dev/streaming#progressive-rendering) won't work.", { onlyOnce: true });
	if (!isHtmlOnly) {
		htmlTags.push({
			htmlTag: () => getPageContextJsonScriptTag(pageContext, streamFromReactStreamingPackage),
			position: positionJavaScriptEntry
		});
		htmlTags.push({
			htmlTag: () => getGlobalContextJsonScriptTag(pageContext),
			position: positionJavaScriptEntry
		});
	}
	const scriptEntry = mergeScriptEntries(pageAssets, viteDevScript, pageContext);
	if (scriptEntry) htmlTags.push({
		htmlTag: scriptEntry,
		position: positionJavaScriptEntry
	});
	injectFilterEntries.filter((asset) => asset.assetType === "script").forEach((asset) => {
		assert$1(!asset.isEntry);
		const htmlTag = inferPreloadTag(asset);
		if (!asset.inject) return;
		const position = asset.inject === "HTML_END" ? positionJavaScriptEntry : asset.inject;
		htmlTags.push({
			htmlTag,
			position
		});
	});
	return htmlTags;
}
function mergeScriptEntries(pageAssets, viteDevScript, pageContext) {
	let scriptEntry = `${viteDevScript}${pageAssets.filter((pageAsset) => pageAsset.isEntry && pageAsset.assetType === "script").map((asset) => inferAssetTag(asset, pageContext)).join("")}`;
	scriptEntry = mergeScriptTags(scriptEntry, pageContext);
	return scriptEntry;
}
function getPageContextJsonScriptTag(pageContext, streamFromReactStreamingPackage) {
	const pageContextClientSerialized = serializePageContextHtml(pageContext, streamFromReactStreamingPackage);
	const nonceAttr = inferNonceAttr(pageContext);
	const htmlTag = `<script id="${htmlElementId_pageContext}" type="application/json"${nonceAttr}>${pageContextClientSerialized}<\/script>`;
	pageContext._pageContextHtmlTag = htmlTag;
	return htmlTag;
}
function getGlobalContextJsonScriptTag(pageContext) {
	const globalContextClientSerialized = getGlobalContextClientSerialized(pageContext, true);
	const nonceAttr = inferNonceAttr(pageContext);
	return `<script id="${htmlElementId_globalContext}" type="application/json"${nonceAttr}>${globalContextClientSerialized}<\/script>`;
}
function assertInjectFilterEntries(injectFilterEntries) {
	try {
		checkForWrongUsage(injectFilterEntries);
	} catch (err) {
		if (err?.message.includes("[Wrong Usage]")) assert$1(false);
		throw err;
	}
}
function assertInjectFilterUsage(injectFilterEntries) {
	checkForWrongUsage(injectFilterEntries);
	checkForWarnings(injectFilterEntries);
}
function checkForWrongUsage(injectFilterEntries) {
	injectFilterEntries.forEach((entry, i) => {
		assertUsage$1(isObject$1(entry), `[injectFilter()] Entry ${i} isn't an object`);
		assertUsage$1(typeof entry.src === "string", `[injectFilter()] Entry ${i} is missing property ${pc.cyan("src")}`);
		assertUsage$1(entry[stamp] === true, `[injectFilter()] Entry ${i} (${entry.src}) isn't the original object, see https://vike.dev/injectFilter`);
		assert$1([
			false,
			"HTML_BEGIN",
			"HTML_END"
		].includes(entry.inject));
		assert$1(entry.assetType === null || typeof entry.assetType === "string");
		assert$1(entry.mediaType === null || typeof entry.mediaType === "string");
		assert$1(typeof entry.isEntry === "boolean");
		assert$1(entry.integrity === null || typeof entry.integrity === "string");
		assert$1(Object.keys(entry).length === 7);
	});
}
function checkForWarnings(injectFilterEntries) {
	injectFilterEntries.forEach((a) => {
		if (a.assetType === "style" && a.isEntry) assertWarning(a.inject, `[injectFilter()] We recommend against not injecting ${a.src}`, { onlyOnce: true });
		if (a.assetType === "script") assertWarning(a.inject, `[injectFilter()] We recommend against not preloading JavaScript (${a.src})`, { onlyOnce: true });
	});
}
function getInjectScriptsAt(pageId, pageConfigs) {
	if (pageConfigs.length === 0) return null;
	const configValue = getConfigValueRuntime(getPageConfig(pageId, pageConfigs), "injectScriptsAt");
	if (!configValue) return null;
	const injectScriptsAt = configValue.value;
	assert$1(configValue.definedAtData);
	const configDefinedAt = getConfigDefinedAt("Config", "injectScriptsAt", configValue.definedAtData);
	assertUsage$1(injectScriptsAt === null || injectScriptsAt === "HTML_BEGIN" || injectScriptsAt === "HTML_END" || injectScriptsAt === "HTML_STREAM", `${configDefinedAt} has an invalid value`);
	return injectScriptsAt;
}
const reachOutCTA = "Create a new GitHub issue to discuss a solution.";
async function getViteDevScript(pageContext) {
	const globalContext = pageContext._globalContext;
	if (globalContext._isProduction) return "";
	const { _viteDevServer: viteDevServer } = globalContext;
	const fakeHtmlBegin = "<html> <head>";
	const fakeHtmlEnd = "</head><body></body></html>";
	let fakeHtml = fakeHtmlBegin + fakeHtmlEnd;
	fakeHtml = viteDevServer ? await viteDevServer.transformIndexHtml("/", fakeHtml) : await getViteRPC().transformIndexHtmlRPC(fakeHtml);
	assertUsage$1(!fakeHtml.includes("vite-plugin-pwa"), `The HTML transformer of ${pc.cyan("vite-plugin-pwa")} cannot be applied, see workaround at https://github.com/vikejs/vike/issues/388#issuecomment-1199280084`);
	assertUsage$1(!fakeHtml.startsWith(fakeHtmlBegin.replace(" ", "")), `Vite plugins that minify the HTML cannot be applied, see https://github.com/vikejs/vike/issues/224`);
	assertUsage$1(fakeHtml.startsWith(fakeHtmlBegin) && fakeHtml.endsWith(fakeHtmlEnd), `You are using a Vite Plugin that transforms the HTML in a way that conflicts with Vike. ${reachOutCTA}`);
	const viteInjection = fakeHtml.slice(13, -27);
	assert$1(viteInjection.includes("script"));
	assertWarning(!viteInjection.includes("import("), `Unexpected Vite injected HMR code. ${reachOutCTA}`, { onlyOnce: true });
	return viteInjection;
}
async function injectHtmlTagsToString(htmlParts, pageContext, injectFilter) {
	const pageAssets = await pageContext.__getPageAssets();
	const htmlTags = await getHtmlTags(pageContext, null, injectFilter, pageAssets, await getViteDevScript(pageContext), false);
	let htmlString = htmlPartsToString(htmlParts, pageAssets);
	htmlString = injectToHtmlBegin(htmlString, htmlTags);
	htmlString = injectToHtmlEnd(htmlString, htmlTags);
	assert$1(htmlTags.filter((snippet) => snippet.position === "HTML_STREAM").length === 0);
	const streamedValuesHtml = await getStreamedValuesHtml(pageContext);
	if (streamedValuesHtml !== null) htmlString = injectToHtmlEnd(htmlString, [{
		htmlTag: streamedValuesHtml,
		position: "HTML_END"
	}]);
	return htmlString;
}
function injectHtmlTagsToStream(pageContext, streamFromReactStreamingPackage, injectFilter) {
	let htmlTags;
	return {
		injectAtStreamBegin,
		injectAtStreamAfterFirstChunk,
		injectAtStreamEnd
	};
	async function injectAtStreamBegin(htmlPartsBegin) {
		const pageAssets = await pageContext.__getPageAssets();
		htmlTags = await getHtmlTags(pageContext, streamFromReactStreamingPackage, injectFilter, pageAssets, await getViteDevScript(pageContext), true);
		let htmlBegin = htmlPartsToString(htmlPartsBegin, pageAssets);
		htmlBegin = injectToHtmlBegin(htmlBegin, htmlTags);
		if (streamFromReactStreamingPackage) injectHtmlTagsUsingStream(htmlTags, streamFromReactStreamingPackage);
		return htmlBegin;
	}
	function injectAtStreamAfterFirstChunk() {
		if (streamFromReactStreamingPackage) return null;
		assert$1(htmlTags);
		const tags = htmlTags.filter((h) => h.position === "HTML_STREAM");
		if (tags.length === 0) return null;
		return joinHtmlTags(tags);
	}
	async function injectAtStreamEnd(htmlPartsEnd, writeHtml) {
		assert$1(htmlTags);
		await resolvePageContextPromise(pageContext);
		let htmlEnd = htmlPartsToString(htmlPartsEnd, await pageContext.__getPageAssets());
		htmlEnd = injectToHtmlEnd(htmlEnd, htmlTags);
		htmlEnd = await writeStreamedValuesHtmlAtStreamEnd(pageContext, htmlEnd, writeHtml);
		return htmlEnd;
	}
}
function injectToHtmlBegin(htmlBegin, htmlTags) {
	htmlBegin = createHtmlHeadIfMissing(htmlBegin);
	htmlBegin = injectHtmlTags(htmlBegin, htmlTags, "HTML_BEGIN");
	return htmlBegin;
}
function injectToHtmlEnd(htmlEnd, htmlTags) {
	htmlEnd = injectHtmlTags(htmlEnd, htmlTags, "HTML_END");
	return htmlEnd;
}
async function resolvePageContextPromise(pageContext) {
	const pageContextPromise = pageContext._pageContextPromise;
	if (!pageContextPromise) return;
	let pageContextProvidedByUser;
	if (isCallable$1(pageContextPromise)) pageContextProvidedByUser = await pageContextPromise();
	else if (isPromise(pageContextPromise)) pageContextProvidedByUser = await pageContextPromise;
	else assert$1(false);
	assertPageContextProvidedByUser(pageContextProvidedByUser, pageContext._renderHook);
	Object.assign(pageContext, pageContextProvidedByUser);
}
function htmlPartsToString(htmlParts, pageAssets) {
	let htmlString = "";
	htmlParts.forEach((p2) => {
		htmlString += typeof p2 === "string" ? p2 : p2(pageAssets);
	});
	return htmlString;
}
function capitalizeFirstLetter(word) {
	if (!word[0]) return word;
	return word[0].toUpperCase() + word.slice(1);
}
function isVikeReactApp() {
	return !!globalThis._isVikeReactApp;
}
function streamFromReactStreamingPackageToString(stream) {
	if (stream.pipe) return streamPipeNodeToString(stream.pipe);
	if (stream.readable) return streamReadableWebToString(stream.readable);
	assert$1(false);
}
function isStreamFromReactStreamingPackage(thing) {
	if (hasProp(thing, "injectToStream", "function")) {
		assertUsage$1(hasProp(thing, "hasStreamEnded", "function"), isVikeReactApp() ? "Update vike-react to its latest version" : "Update react-streaming to its latest version");
		return true;
	}
	return false;
}
function getStreamOfReactStreamingPackage(stream) {
	if (stream.pipe) return { __streamPipeNode: stream.pipe };
	if (stream.readable) return stream.readable;
	assert$1(false);
}
const debug = createDebug("vike:stream");
function isStreamReadableWeb(thing) {
	return typeof ReadableStream !== "undefined" && thing instanceof ReadableStream;
}
function isStreamWritableWeb(thing) {
	return typeof WritableStream !== "undefined" && thing instanceof WritableStream;
}
function isStreamReadableNode(thing) {
	if (isStreamReadableWeb(thing)) return false;
	return hasProp(thing, "read", "function");
}
function isStreamWritableNode(thing) {
	if (isStreamWritableWeb(thing)) return false;
	return hasProp(thing, "write", "function");
}
async function streamReadableNodeToString(readableNode) {
	const chunks = [];
	return new Promise((resolve, reject) => {
		readableNode.on("data", (chunk2) => chunks.push(Buffer.from(chunk2)));
		readableNode.on("error", (err) => reject(err));
		readableNode.on("end", () => resolve(Buffer.concat(chunks).toString("utf8")));
	});
}
async function streamReadableWebToString(readableWeb) {
	const reader = readableWeb.getReader();
	const { decode, getClosingChunk } = decodeChunks();
	let str = "";
	while (true) {
		const { done, value } = await reader.read();
		if (done) break;
		str += decode(value);
	}
	str += getClosingChunk();
	return str;
}
async function awaitFirstChunk(stream, onErrorWhileStreaming) {
	const reader = stream.getReader();
	const firstChunk = await reader.read();
	return new ReadableStream({
		start(controller) {
			if (firstChunk.done) controller.close();
			else controller.enqueue(firstChunk.value);
		},
		async pull(controller) {
			let chunk2;
			try {
				chunk2 = await reader.read();
			} catch (err) {
				onErrorWhileStreaming(err);
				controller.error(err);
				return;
			}
			if (chunk2.done) controller.close();
			else controller.enqueue(chunk2.value);
		},
		cancel(reason) {
			return reader.cancel(reason);
		}
	});
}
async function stringToStreamReadableNode(str) {
	const { Readable } = await loadStreamNodeModule();
	return Readable.from(typeof str === "string" ? str : [str]);
}
async function streamReadableWebToStreamReadableNode(stream) {
	const { Readable } = await loadStreamNodeModule();
	return Readable.fromWeb(stream);
}
function stringToStreamReadableWeb(str) {
	assertReadableStreamConstructor();
	return new ReadableStream({ start(controller) {
		controller.enqueue(encodeForWebStream(str));
		controller.close();
	} });
}
function stringToStreamPipeNode(str) {
	return (writable) => {
		writable.write(str);
		writable.end();
	};
}
function stringToStreamPipeWeb(str) {
	return (writable) => {
		const writer = writable.getWriter();
		writer.write(encodeForWebStream(str));
		writer.close();
	};
}
async function streamPipeNodeToString(streamPipeNode) {
	let str = "";
	let resolve;
	let reject;
	const promise2 = new Promise((resolve_, reject_) => {
		resolve = () => resolve_(str);
		reject = reject_;
	});
	const { Writable } = await loadStreamNodeModule();
	streamPipeNode(new Writable({
		write(chunk2, _encoding, callback) {
			const s = chunk2.toString();
			assert$1(typeof s === "string");
			str += s;
			callback();
		},
		final(callback) {
			resolve();
			callback();
		},
		destroy(err) {
			if (err) reject(err);
			else resolve();
		}
	}));
	return promise2;
}
function streamPipeWebToString(streamPipeWeb) {
	const { decode, getClosingChunk } = decodeChunks();
	let str = "";
	let resolve;
	const promise2 = new Promise((r) => resolve = r);
	streamPipeWeb(new WritableStream({
		write(chunk2) {
			str += decode(chunk2);
		},
		close() {
			str += getClosingChunk();
			resolve(str);
		}
	}));
	return promise2;
}
async function getStreamReadableNode(htmlRender) {
	if (typeof htmlRender === "string" || htmlRender instanceof Uint8Array) return stringToStreamReadableNode(htmlRender);
	if (isStreamReadableNode(htmlRender)) return htmlRender;
	if (isStreamReadableWeb(htmlRender)) return streamReadableWebToStreamReadableNode(htmlRender);
	return null;
}
function getStreamReadableWeb(htmlRender) {
	if (typeof htmlRender === "string" || htmlRender instanceof Uint8Array) return stringToStreamReadableWeb(htmlRender);
	if (isStreamReadableWeb(htmlRender)) return htmlRender;
	if (isStreamPipeWeb(htmlRender)) {
		const streamPipeWeb = getStreamPipeWeb(htmlRender);
		assert$1(streamPipeWeb);
		const { readable, writable } = new TransformStream();
		streamPipeWeb(writable);
		return readable;
	}
	if (isStreamReadableNode(htmlRender) || isStreamPipeNode(htmlRender)) {
		const { readable, writable } = new TransformStream();
		loadStreamNodeModule().then(({ Readable, PassThrough }) => {
			const passThrough = new PassThrough();
			pipeToStreamWritableNode(htmlRender, passThrough);
			Readable.toWeb(passThrough).pipeTo(writable).catch(() => {});
		});
		return readable;
	}
	assert$1(false);
}
function pipeToStreamWritableWeb(htmlRender, writable) {
	if (typeof htmlRender === "string" || htmlRender instanceof Uint8Array) {
		stringToStreamPipeWeb(htmlRender)(writable);
		return true;
	}
	if (isStreamReadableWeb(htmlRender)) {
		htmlRender.pipeTo(writable).catch(() => {});
		return true;
	}
	if (isStreamPipeWeb(htmlRender)) {
		const streamPipeWeb = getStreamPipeWeb(htmlRender);
		assert$1(streamPipeWeb);
		streamPipeWeb(writable);
		return true;
	}
	if (isStreamReadableNode(htmlRender) || isStreamPipeNode(htmlRender)) return false;
	assert$1(false);
}
function pipeToStreamWritableNode(htmlRender, writable) {
	if (typeof htmlRender === "string" || htmlRender instanceof Uint8Array) {
		stringToStreamPipeNode(htmlRender)(writable);
		return true;
	}
	if (isStreamPipeNode(htmlRender)) {
		const streamPipeNode = getStreamPipeNode(htmlRender);
		assert$1(streamPipeNode);
		streamPipeNode(writable);
		return true;
	}
	if (isStreamReadableNode(htmlRender) || isStreamReadableWeb(htmlRender)) {
		getStreamReadableNode(htmlRender).then(async (readable) => {
			assert$1(readable);
			const { pipeline } = await loadStreamNodeModule();
			if (writable.destroyed) return readable.destroy();
			pipeline(readable, writable, () => {});
			const w = writable;
			readable.on("data", () => w.flush?.());
		});
		return true;
	}
	if (isStreamPipeWeb(htmlRender)) return false;
	assert$1(false);
}
async function processStream(streamOriginal, { injectStringAtBegin, injectStringAfterFirstChunk, injectStringAtEnd, onErrorWhileStreaming, enableEagerStreaming, onCancel }) {
	const buffer = [];
	let streamOriginalHasStartedEmitting = false;
	let streamOriginalEnded = false;
	let streamClosed = false;
	let onEndWasCalled = false;
	let isReadyToWrite = false;
	let wrapperCreated = false;
	let shouldFlushStream = false;
	let resolve;
	let reject;
	let promiseHasResolved = false;
	let injectStringAfterFirstChunk_done = false;
	const streamWrapperPromise = new Promise((resolve_, reject_) => {
		resolve = (streamWrapper2) => {
			promiseHasResolved = true;
			resolve_(streamWrapper2);
		};
		reject = (err) => {
			promiseHasResolved = true;
			reject_(err);
		};
	});
	let resolveReadyToWrite;
	const promiseReadyToWrite = new Promise((r) => resolveReadyToWrite = r);
	if (injectStringAtBegin) {
		writeStream(await injectStringAtBegin());
		flushStream();
	}
	const onStreamDataOrEnd = (cb) => {
		assert$1(streamOriginalEnded === false);
		streamOriginalHasStartedEmitting = true;
		cb();
		if (wrapperCreated) resolvePromise();
	};
	const { streamWrapper, streamWrapperOperations } = await createStreamWrapper({
		streamOriginal,
		onReadyToWrite() {
			debug("stream begin");
			isReadyToWrite = true;
			flushBuffer();
			resolveReadyToWrite();
		},
		onError(err) {
			onCancel();
			if (!promiseHasResolved) reject(err);
			else onErrorWhileStreaming(err);
		},
		onData(chunk2) {
			onStreamDataOrEnd(() => {
				writeStream(chunk2);
				if (injectStringAfterFirstChunk && !injectStringAfterFirstChunk_done) {
					const injectedChunk = injectStringAfterFirstChunk();
					if (injectedChunk !== null) writeStream(injectedChunk);
					injectStringAfterFirstChunk_done = true;
				}
			});
		},
		async onEnd(isCancel) {
			try {
				assert$1(!onEndWasCalled);
				onEndWasCalled = true;
				debug("stream end");
				onStreamDataOrEnd(() => {
					streamOriginalEnded = true;
				});
				if (injectStringAtEnd && !isCancel) writeStream(await injectStringAtEnd((html) => {
					writeStream(html);
					flushStream();
				}));
				await promiseReadyToWrite;
				assert$1(isReady());
				if (!isCancel) flushBuffer();
				streamClosed = true;
				debug("stream ended");
			} catch (err) {
				if (!isVikeBug(err)) {
					console.error(err);
					assert$1(false);
				}
				throw err;
			}
		},
		onFlush() {
			flushStream();
		},
		onCancel
	});
	wrapperCreated = true;
	flushBuffer();
	if (!delayStreamStart()) resolvePromise();
	return streamWrapperPromise;
	function writeStream(chunk2) {
		buffer.push(chunk2);
		flushBuffer();
	}
	function flushBuffer() {
		if (!isReady()) return;
		assert$1(!streamClosed);
		buffer.forEach((chunk2) => {
			streamWrapperOperations.writeChunk(chunk2);
		});
		buffer.length = 0;
		if (shouldFlushStream) flushStream();
	}
	function resolvePromise() {
		assert$1(!delayStreamStart());
		assert$1(wrapperCreated);
		debug("stream promise resolved");
		resolve(streamWrapper);
	}
	function flushStream() {
		if (!isReady()) {
			shouldFlushStream = true;
			return;
		}
		if (streamWrapperOperations.flushStream === null) return;
		streamWrapperOperations.flushStream();
		shouldFlushStream = false;
		debug("stream flushed");
	}
	function isReady() {
		return isReadyToWrite && wrapperCreated && !delayStreamStart();
	}
	function delayStreamStart() {
		return !enableEagerStreaming && !streamOriginalHasStartedEmitting;
	}
}
async function createStreamWrapper({ streamOriginal, onError, onData, onEnd, onFlush, onReadyToWrite, onCancel }) {
	if (isStreamFromReactStreamingPackage(streamOriginal)) {
		debug(`onRenderHtml() hook returned ${pc.cyan("react-streaming")} result`);
		streamOriginal = getStreamOfReactStreamingPackage(streamOriginal);
	}
	if (isStreamPipeNode(streamOriginal)) {
		debug("onRenderHtml() hook returned Node.js Stream Pipe");
		let writableOriginal = null;
		const pipeProxy = (writable_) => {
			writableOriginal = writable_;
			debug("original Node.js Writable received");
			const onClose = () => {
				if (!hasEnded) onCancel();
				writableProxy.destroy();
			};
			if (writableOriginal.destroyed) onClose();
			else writableOriginal.on("close", onClose);
			onReadyToWrite();
			if (hasEnded) writableOriginal.end();
		};
		stampPipe(pipeProxy, "node-stream");
		const writeChunk = (chunk2) => {
			assert$1(writableOriginal);
			writableOriginal.write(chunk2);
			debugWithChunk("data written (Node.js Writable)", chunk2);
		};
		const flushStream = () => {
			assert$1(writableOriginal);
			if (typeof writableOriginal.flush === "function") {
				writableOriginal.flush();
				debug("stream flush() performed (Node.js Writable)");
			}
		};
		let hasEnded = false;
		const endStream = () => {
			hasEnded = true;
			if (writableOriginal) writableOriginal.end();
		};
		const { Writable } = await loadStreamNodeModule();
		const writableProxy = new Writable({
			async write(chunk2, _encoding, callback) {
				onData(chunk2);
				callback();
			},
			async destroy(err, callback) {
				if (err) onError(err);
				else await onEnd();
				callback(err);
				endStream();
			}
		});
		objectAssign(writableProxy, { flush: () => {
			onFlush();
		} });
		assert$1(typeof writableProxy.flush === "function");
		getStreamPipeNode(streamOriginal)(writableProxy);
		return {
			streamWrapper: pipeProxy,
			streamWrapperOperations: {
				writeChunk,
				flushStream
			}
		};
	}
	if (isStreamPipeWeb(streamOriginal)) {
		debug("onRenderHtml() hook returned Web Stream Pipe");
		let writerOriginal = null;
		const pipeProxy = (writableOriginal) => {
			writerOriginal = writableOriginal.getWriter();
			debug("original Web Writable received");
			writerOriginal.closed.catch((err) => {
				onCancel();
				readerProxy?.cancel(err);
			});
			(async () => {
				try {
					await writerOriginal.ready;
				} catch (e) {}
				onReadyToWrite();
				if (hasEnded) writerOriginal.close();
			})();
		};
		stampPipe(pipeProxy, "web-stream");
		const writeChunk = (chunk2) => {
			assert$1(writerOriginal);
			writerOriginal.write(encodeForWebStream(chunk2)).catch(() => {});
			debugWithChunk("data written (Web Writable)", chunk2);
		};
		const flushStream = null;
		let hasEnded = false;
		const endStream = () => {
			hasEnded = true;
			if (writerOriginal) writerOriginal.close().catch(() => {});
		};
		let writableProxy;
		let readerProxy;
		if (typeof ReadableStream !== "function") writableProxy = new WritableStream({
			write(chunk2) {
				onData(chunk2);
			},
			async close() {
				await onEnd();
				endStream();
			},
			abort(err) {
				onError(err);
				endStream();
			}
		});
		else {
			const { readable, writable } = new TransformStream();
			writableProxy = writable;
			readerProxy = readable.getReader();
			handleReadableWeb(readerProxy, {
				onData,
				onError(err) {
					onError(err);
					endStream();
				},
				async onEnd() {
					await onEnd();
					endStream();
				}
			});
		}
		getStreamPipeWeb(streamOriginal)(writableProxy);
		return {
			streamWrapper: pipeProxy,
			streamWrapperOperations: {
				writeChunk,
				flushStream
			}
		};
	}
	if (isStreamReadableWeb(streamOriginal)) {
		debug("onRenderHtml() hook returned Web Readable");
		const readerOriginal = streamOriginal.getReader();
		let isClosed = false;
		let isCancel = false;
		const closeStream = async () => {
			if (isClosed) return;
			await onEnd(isCancel);
			isClosed = true;
			if (!isCancel) controllerProxy.close();
		};
		let controllerProxy;
		assertReadableStreamConstructor();
		const readableProxy = new ReadableStream({
			start(controller) {
				controllerProxy = controller;
				onReadyToWrite();
				handleReadableWeb(readerOriginal, {
					onData,
					onError(err) {
						onError(err);
						controllerProxy.close();
					},
					async onEnd() {
						await closeStream();
					}
				});
			},
			async cancel(reason) {
				debug("stream cancelled");
				isCancel = true;
				onCancel();
				await readerOriginal.cancel(reason);
			}
		});
		const writeChunk = (chunk2) => {
			if (!isCancel && !isClosed) {
				controllerProxy.enqueue(encodeForWebStream(chunk2));
				debugWithChunk("data written (Web Readable)", chunk2);
			} else debugWithChunk("data emitted but not written (Web Readable)", chunk2);
		};
		return {
			streamWrapper: readableProxy,
			streamWrapperOperations: {
				writeChunk,
				flushStream: null
			}
		};
	}
	if (isStreamReadableNode(streamOriginal)) {
		debug("onRenderHtml() hook returned Node.js Readable");
		const readableOriginal = streamOriginal;
		const { Readable } = await loadStreamNodeModule();
		if (readableOriginal._read === Readable.prototype._read) readableOriginal._read = function() {};
		const writeChunk = (chunk2) => {
			readableProxy.push(chunk2);
			debugWithChunk("data written (Node.js Readable)", chunk2);
		};
		const flushStream = null;
		const closeProxy = () => {
			readableProxy.push(null);
		};
		const readableProxy = new Readable({ read() {} });
		readableProxy.once("close", () => {
			if (!readableProxy.readableEnded) onCancel();
			readableOriginal.destroy();
		});
		onReadyToWrite();
		readableOriginal.on("data", (chunk2) => {
			onData(chunk2);
		});
		readableOriginal.on("error", (err) => {
			onError(err);
			closeProxy();
		});
		readableOriginal.on("end", async () => {
			await onEnd();
			closeProxy();
		});
		return {
			streamWrapper: readableProxy,
			streamWrapperOperations: {
				writeChunk,
				flushStream
			}
		};
	}
	assert$1(false);
}
async function handleReadableWeb(reader, { onData, onError, onEnd }) {
	while (true) {
		let result;
		try {
			result = await reader.read();
		} catch (err) {
			onError(err);
			return;
		}
		const { value, done } = result;
		if (done) break;
		onData(value);
	}
	await onEnd();
}
function isStream(something) {
	if (isStreamReadableWeb(something) || isStreamReadableNode(something) || isStreamPipeNode(something) || isStreamPipeWeb(something) || isStreamFromReactStreamingPackage(something)) return true;
	return false;
}
const __streamPipeWeb = "__streamPipeWeb";
function getStreamPipeWeb(thing) {
	if (!isStreamPipeWeb(thing)) return null;
	if (isObject$1(thing)) {
		assert$1(thing);
		return thing[__streamPipeWeb];
	} else {
		assert$1(isCallable$1(thing) && "isWebStreamPipe" in thing);
		return thing;
	}
}
function isStreamPipeWeb(thing) {
	if (isObject$1(thing) && __streamPipeWeb in thing) return true;
	if (isCallable$1(thing) && "isWebStreamPipe" in thing) return true;
	return false;
}
const __streamPipeNode = "__streamPipeNode";
function getStreamPipeNode(thing) {
	if (!isStreamPipeNode(thing)) return null;
	if (isObject$1(thing)) {
		assert$1(__streamPipeNode in thing);
		return thing[__streamPipeNode];
	} else {
		assert$1(isCallable$1(thing) && "isNodeStreamPipe" in thing);
		return thing;
	}
}
function isStreamPipeNode(thing) {
	if (isObject$1(thing) && __streamPipeNode in thing) return true;
	if (isCallable$1(thing) && "isNodeStreamPipe" in thing) return true;
	return false;
}
function stampPipe(pipe2, pipeType) {
	assertUsage$1(pipeType, `stampPipe(pipe, pipeType): argument ${pc.cyan("pipeType")} is missing.)`, { showStackTrace: true });
	assertUsage$1(["web-stream", "node-stream"].includes(pipeType), `stampPipe(pipe, pipeType): argument ${pc.cyan("pipeType")} should be either ${pc.cyan("'web-stream'")} or ${pc.cyan("'node-stream'")}.`, { showStackTrace: true });
	if (pipeType === "node-stream") Object.assign(pipe2, { isNodeStreamPipe: true });
	else Object.assign(pipe2, { isWebStreamPipe: true });
}
async function streamToString(stream) {
	if (isStreamReadableWeb(stream)) return await streamReadableWebToString(stream);
	if (isStreamReadableNode(stream)) return await streamReadableNodeToString(stream);
	if (isStreamPipeNode(stream)) return await streamPipeNodeToString(getStreamPipeNode(stream));
	if (isStreamPipeWeb(stream)) return await streamPipeWebToString(getStreamPipeWeb(stream));
	if (isStreamFromReactStreamingPackage(stream)) return await streamFromReactStreamingPackageToString(stream);
	assert$1(false);
}
function assertReadableStreamConstructor() {
	assertUsage$1(typeof ReadableStream === "function", "ReadableStream constructor isn't available in the global scope. If the target environment does support web streams, consider using pipeToWebWritable() with an existing WritableStream instance instead.");
}
let encoder;
function encodeForWebStream(thing) {
	if (!encoder) encoder = new TextEncoder();
	if (typeof thing === "string") return encoder.encode(thing);
	return thing;
}
async function loadStreamNodeModule() {
	const { Readable, Writable, PassThrough, pipeline } = (await import_("stream")).default;
	return {
		Readable,
		Writable,
		PassThrough,
		pipeline
	};
}
function getStreamName(kind, type) {
	let typeName = capitalizeFirstLetter(type);
	if (typeName === "Node") typeName = "Node.js";
	const kindName = capitalizeFirstLetter(kind);
	if (kind !== "pipe") return `a ${kindName} ${typeName} Stream`;
	if (kind === "pipe") return `a ${typeName} Stream Pipe`;
	assert$1(false);
}
function inferStreamName(stream) {
	if (isStreamReadableWeb(stream)) return getStreamName("readable", "web");
	if (isStreamReadableNode(stream)) return getStreamName("readable", "node");
	if (isStreamPipeNode(stream)) return getStreamName("pipe", "node");
	if (isStreamPipeWeb(stream)) return getStreamName("pipe", "web");
	assert$1(false);
}
function decodeChunks() {
	const decoder = new TextDecoder();
	const decode = (chunk2) => {
		if (typeof chunk2 === "string") return chunk2;
		else if (chunk2 instanceof Uint8Array) return decoder.decode(chunk2, { stream: true });
		else assert$1(false);
	};
	const getClosingChunk = () => {
		return decoder.decode();
	};
	return {
		decode,
		getClosingChunk
	};
}
function debugWithChunk(msg, chunk2) {
	if (!debug.isActivated) return;
	let chunkStr;
	try {
		chunkStr = new TextDecoder().decode(chunk2);
	} catch (err) {
		chunkStr = String(chunk2);
	}
	debug(msg, chunkStr);
}
function isDocumentHtml(something) {
	if (isTemplateWrapped(something) || isEscapedString(something) || isStream(something)) return true;
	return false;
}
async function renderDocumentHtml(documentHtml, pageContext, onErrorWhileStreaming, injectFilter) {
	if (isEscapedString(documentHtml)) {
		objectAssign(pageContext, { _isStream: false });
		let htmlString = getEscapedString(documentHtml);
		htmlString = await injectHtmlTagsToString([htmlString], pageContext, injectFilter);
		return htmlString;
	}
	if (isStream(documentHtml)) {
		objectAssign(pageContext, { _isStream: true });
		return await renderHtmlStream(documentHtml, null, pageContext, onErrorWhileStreaming, injectFilter);
	}
	if (isTemplateWrapped(documentHtml)) {
		const render = renderTemplate(documentHtml._template, pageContext);
		if (!("htmlStream" in render)) {
			objectAssign(pageContext, { _isStream: false });
			const { htmlPartsAll } = render;
			return await injectHtmlTagsToString(htmlPartsAll, pageContext, injectFilter);
		} else {
			objectAssign(pageContext, { _isStream: true });
			const { htmlStream } = render;
			return await renderHtmlStream(htmlStream, {
				htmlPartsBegin: render.htmlPartsBegin,
				htmlPartsEnd: render.htmlPartsEnd
			}, pageContext, onErrorWhileStreaming, injectFilter);
		}
	}
	assert$1(false);
}
async function renderHtmlStream(streamOriginal, injectString, pageContext, onErrorWhileStreaming, injectFilter) {
	const processStreamOptions = {
		onErrorWhileStreaming,
		enableEagerStreaming: pageContext.enableEagerStreaming,
		onCancel: () => cancelStreamedValuesHtml(pageContext)
	};
	if (injectString) {
		let streamFromReactStreamingPackage = null;
		if (isStreamFromReactStreamingPackage(streamOriginal) && !streamOriginal.disabled) streamFromReactStreamingPackage = streamOriginal;
		const { injectAtStreamBegin, injectAtStreamAfterFirstChunk, injectAtStreamEnd } = injectHtmlTagsToStream(pageContext, streamFromReactStreamingPackage, injectFilter);
		processStreamOptions.injectStringAtBegin = async () => {
			return await injectAtStreamBegin(injectString.htmlPartsBegin);
		};
		processStreamOptions.injectStringAtEnd = async (writeHtml) => {
			return await injectAtStreamEnd(injectString.htmlPartsEnd, writeHtml);
		};
		processStreamOptions.injectStringAfterFirstChunk = () => {
			return injectAtStreamAfterFirstChunk();
		};
	}
	let makeClosableAgain = () => {};
	if (isStreamFromReactStreamingPackage(streamOriginal)) makeClosableAgain = streamOriginal.doNotClose();
	try {
		return await processStream(streamOriginal, processStreamOptions);
	} finally {
		makeClosableAgain();
	}
}
function isTemplateWrapped(something) {
	return hasProp(something, "_template");
}
function isEscapedString(something) {
	const result = hasProp(something, "_escaped");
	if (result) assert$1(hasProp(something, "_escaped", "string"));
	return result;
}
function getEscapedString(escapedString) {
	let htmlString;
	assert$1(hasProp(escapedString, "_escaped"));
	htmlString = escapedString._escaped;
	assert$1(typeof htmlString === "string");
	return htmlString;
}
function dangerouslySkipEscape(alreadyEscapedString) {
	return _dangerouslySkipEscape(alreadyEscapedString);
}
function _dangerouslySkipEscape(arg) {
	if (hasProp(arg, "_escaped")) {
		assert$1(isEscapedString(arg));
		return arg;
	}
	assertUsage$1(!isPromise(arg), `[dangerouslySkipEscape(${pc.cyan("str")})] Argument ${pc.cyan("str")} is a promise. It should be a string instead (or a stream). Make sure to ${pc.cyan("await str")}.`, { showStackTrace: true });
	if (typeof arg === "string") return { _escaped: arg };
	assertWarning(false, `[dangerouslySkipEscape(${pc.cyan("str")})] Argument ${pc.cyan("str")} should be a string but we got ${pc.cyan(`typeof str === "${typeof arg}"`)}.`, {
		onlyOnce: false,
		showStackTrace: true
	});
	return { _escaped: String(arg) };
}
function renderTemplate(templateContent, pageContext) {
	const htmlPartsBegin = [];
	const htmlPartsEnd = [];
	let htmlStream = null;
	const addHtmlPart = (htmlPart) => {
		if (htmlStream === null) htmlPartsBegin.push(htmlPart);
		else htmlPartsEnd.push(htmlPart);
	};
	const setStream = (stream) => {
		const { hookName, hookFilePath } = pageContext._renderHook;
		assertUsage$1(!htmlStream, `Injecting two streams in ${pc.cyan("escapeInject")} template tag of ${hookName}() hook defined by ${hookFilePath}. Inject only one stream instead.`);
		htmlStream = stream;
	};
	const { templateStrings, templateVariables } = templateContent;
	for (let i = 0; i < templateVariables.length; i++) {
		addHtmlPart(templateStrings[i]);
		let templateVar = templateVariables[i];
		if (isEscapedString(templateVar)) {
			addHtmlPart(getEscapedString(templateVar));
			continue;
		}
		if (isTemplateWrapped(templateVar)) {
			const result = renderTemplate(templateVar._template, pageContext);
			if (!("htmlStream" in result)) result.htmlPartsAll.forEach(addHtmlPart);
			else {
				result.htmlPartsBegin.forEach(addHtmlPart);
				setStream(result.htmlStream);
				result.htmlPartsEnd.forEach(addHtmlPart);
			}
			continue;
		}
		if (isStream(templateVar)) {
			setStream(templateVar);
			continue;
		}
		const getErrMsg2 = (msg) => {
			const { hookName, hookFilePath } = pageContext._renderHook;
			return [`The ${i === 0 && "1st" || i === 1 && "2nd" || i === 2 && "3rd" || `${i}-th`} HTML variable is ${msg}`, `The HTML was provided by the ${hookName}() hook at ${hookFilePath}.`].filter(Boolean).join(" ");
		};
		assertUsage$1(!isPromise(templateVar), getErrMsg2(`a promise, did you forget to ${pc.cyan("await")} the promise?`));
		if (templateVar === void 0 || templateVar === null) {
			const msgVal = pc.cyan(String(templateVar));
			assertWarning(false, getErrMsg2(`${msgVal} which will be converted to an empty string. Pass the empty string ${pc.cyan("''")} instead of ${msgVal} to remove this warning.`), { onlyOnce: false });
			templateVar = "";
		}
		{
			const varType = typeof templateVar;
			if (varType !== "string") assertUsage$1(false, getErrMsg2(`${pc.cyan(`typeof htmlVariable === "${varType}"`)} but a string or stream (https://vike.dev/streaming) is expected instead.`));
		}
		{
			const { _isProduction: isProduction } = pageContext._globalContext;
			if (isHtml(templateVar) && !isProduction) assertWarning(false, getErrMsg2(`${pc.cyan(String(templateVar))} which seems to be HTML code. Did you forget to wrap the value with dangerouslySkipEscape()?`), { onlyOnce: false });
		}
		addHtmlPart(escapeHtml(templateVar));
	}
	assert$1(templateStrings.length === templateVariables.length + 1);
	addHtmlPart(templateStrings[templateStrings.length - 1]);
	if (htmlStream === null) {
		assert$1(htmlPartsEnd.length === 0);
		return { htmlPartsAll: htmlPartsBegin };
	}
	return {
		htmlStream,
		htmlPartsBegin,
		htmlPartsEnd
	};
}
async function getHtmlString(htmlRender) {
	if (typeof htmlRender === "string") return htmlRender;
	if (isStream(htmlRender)) return streamToString(htmlRender);
	assert$1(false);
}
function isSameErrorMessage(err1, err2) {
	if (!isObject$1(err1) || !isObject$1(err2)) return false;
	return err1.message === err2.message;
}
function updateType(thing, clone) {
	assert$1(thing === clone);
}
const textEncoder = new TextEncoder();
function getPageContextJson(pageContext) {
	const { pageContextSerialized, streamedValues } = getPageContextClientSerialized(pageContext, false);
	if (streamedValues.length === 0) return pageContextSerialized;
	let pump;
	let isCancelled = false;
	return new ReadableStream({
		start(controller) {
			const enqueue = (line) => controller.enqueue(textEncoder.encode(line + "\n"));
			enqueue("[" + pageContextSerialized);
			pump = pumpStreamedValues(pageContext, streamedValues, (line) => enqueue("," + line), { failFast: false });
			pump.done.then(() => {
				if (isCancelled) return;
				enqueue("]");
				controller.close();
			});
		},
		cancel() {
			isCancelled = true;
			pump.cancel();
		}
	});
}
const streamDocs = "See https://vike.dev/streaming for more information.";
function getHttpResponseBody(htmlRender, renderHook) {
	if (typeof htmlRender !== "string") assertUsage$1(false, getErrMsg(htmlRender, renderHook, "body", `Use ${pc.cyan("pageContext.httpResponse.pipe()")} instead`));
	return htmlRender;
}
function getHttpResponseBodyStreamHandlers(htmlRender, renderHook) {
	return {
		pipe(writable) {
			const getErrMsgMixingStreamTypes = (writableType) => `The ${getErrMsgBody(htmlRender, renderHook)} while a ${writableType} was passed to pageContext.httpResponse.pipe() which is contradictory. You cannot mix a Web Stream with a Node.js Stream.`;
			if (isStreamWritableWeb(writable)) {
				if (pipeToStreamWritableWeb(htmlRender, writable)) return;
				else {
					assert$1(isStreamReadableNode(htmlRender) || isStreamPipeNode(htmlRender));
					assertUsage$1(false, getErrMsgMixingStreamTypes("Web Writable"));
				}
			}
			if (isStreamWritableNode(writable)) {
				if (pipeToStreamWritableNode(htmlRender, writable)) return;
				else {
					assert$1(isStreamReadableWeb(htmlRender) || isStreamPipeWeb(htmlRender));
					assertUsage$1(false, getErrMsgMixingStreamTypes("Node.js Writable"));
				}
			}
			assertUsage$1(false, `The argument ${pc.cyan("writable")} passed to ${pc.cyan("pageContext.httpResponse.pipe(writable)")} doesn't seem to be ${getStreamName("writable", "web")} nor ${getStreamName("writable", "node")}.`);
		},
		getReadableWebStream() {
			return getStreamReadableWeb(htmlRender);
		},
		async getReadableNodeStream() {
			const nodeStream = await getStreamReadableNode(htmlRender);
			if (nodeStream === null) assertUsage$1(false, getErrMsg(htmlRender, renderHook, "getReadableNodeStream()", getFixMsg("readable", "node")));
			return nodeStream;
		},
		async getBody() {
			if (htmlRender instanceof Uint8Array) try {
				return new TextDecoder("utf-8", { fatal: true }).decode(htmlRender);
			} catch {
				assertUsage$1(false, getErrMsg(htmlRender, renderHook, "getBody()", `The Uint8Array isn't UTF-8 text: use ${pc.cyan("pageContext.httpResponse.pipe()")} instead`));
			}
			return await getHtmlString(htmlRender);
		},
		async getNodeStream() {
			assertWarning(false, "`pageContext.httpResponse.getNodeStream()` is outdated, use `pageContext.httpResponse.getReadableNodeStream()` instead. " + streamDocs, {
				onlyOnce: true,
				showStackTrace: true
			});
			const nodeStream = await getStreamReadableNode(htmlRender);
			if (nodeStream === null) assertUsage$1(false, getErrMsg(htmlRender, renderHook, "getNodeStream()", getFixMsg("readable", "node")));
			return nodeStream;
		},
		getWebStream() {
			assertWarning(false, "`pageContext.httpResponse.getWebStream(res)` is outdated, use `pageContext.httpResponse.getReadableWebStream(res)` instead. " + streamDocs, {
				onlyOnce: true,
				showStackTrace: true
			});
			return getStreamReadableWeb(htmlRender);
		},
		pipeToWebWritable(writable) {
			assertWarning(false, "`pageContext.httpResponse.pipeToWebWritable(res)` is outdated, use `pageContext.httpResponse.pipe(res)` instead. " + streamDocs, {
				onlyOnce: true,
				showStackTrace: true
			});
			if (!pipeToStreamWritableWeb(htmlRender, writable)) assertUsage$1(false, getErrMsg(htmlRender, renderHook, "pipeToWebWritable()"));
		},
		pipeToNodeWritable(writable) {
			assertWarning(false, "`pageContext.httpResponse.pipeToNodeWritable(res)` is outdated, use `pageContext.httpResponse.pipe(res)` instead. " + streamDocs, {
				onlyOnce: true,
				showStackTrace: true
			});
			if (!pipeToStreamWritableNode(htmlRender, writable)) assertUsage$1(false, getErrMsg(htmlRender, renderHook, "pipeToNodeWritable()"));
		}
	};
	function getFixMsg(kind, type) {
		const streamName = getStreamName(kind, type);
		assert$1([
			"a ",
			"an ",
			"the "
		].some((s) => streamName.startsWith(s)));
		if (!renderHook) return `Use ${pc.cyan("pageContext.httpResponse.pipe()")} instead`;
		const { hookFilePath, hookName } = renderHook;
		return `Make sure the ${hookName}() hook defined by ${hookFilePath} provides ${streamName} instead`;
	}
}
function getErrMsg(htmlRender, renderHook, method, msgAddendum) {
	assert$1(!msgAddendum || !msgAddendum.endsWith("."));
	return [
		`pageContext.httpResponse.${method} can't be used because the ${getErrMsgBody(htmlRender, renderHook)}`,
		msgAddendum,
		streamDocs
	].filter(Boolean).join(". ");
}
function getErrMsgBody(htmlRender, renderHook) {
	if (!renderHook) return `HTTP response body is ${getHookReturnType(htmlRender)}`;
	const { hookFilePath, hookName } = renderHook;
	const hookReturnType = getHookReturnType(htmlRender);
	assert$1([
		"a ",
		"an ",
		"the "
	].some((s) => hookReturnType.startsWith(s)));
	const errMsgBody = `${hookName}() hook defined by ${hookFilePath} provides ${hookReturnType}`;
	assert$1(!errMsgBody.endsWith(" "));
	return errMsgBody;
}
function getHookReturnType(htmlRender) {
	if (typeof htmlRender === "string") return "an HTML string";
	else if (htmlRender instanceof Uint8Array) return "a Uint8Array";
	else if (isStream(htmlRender)) return inferStreamName(htmlRender);
	else assert$1(false);
}
function getEarlyHints(assets) {
	const earlyHints = [];
	assets.forEach((asset) => {
		if (isFontFallback(asset, earlyHints)) return;
		earlyHints.push({
			...asset,
			earlyHintLink: inferEarlyHintLink(asset)
		});
	});
	return earlyHints;
}
const cacheControlDisable = "no-store, max-age=0";
function getCacheControl(pageId, pageConfigs) {
	if (pageConfigs.length === 0) return cacheControlDisable;
	if (pageId) {
		const value = getConfigValueRuntime(getPageConfig(pageId, pageConfigs), "cacheControl", "string")?.value;
		if (value) return value;
	}
	return cacheControlDisable;
}
function resolveHeadersResponseFinal(pageContext, statusCode) {
	const headersResponse = pageContext.headersResponse || new Headers();
	if (statusCode >= 500) headersResponse.set("Cache-Control", cacheControlDisable);
	const headers = getHeadersSetCookieAborted(pageContext);
	headersResponse.forEach((value, key) => {
		headers.push([key, value]);
	});
	return headers;
}
function resolveHeadersResponseSetCookie(pageContext) {
	const headersResponse = pageContext.headersResponse || new Headers();
	const headers = getHeadersSetCookieAborted(pageContext);
	headersResponse.getSetCookie().forEach((value) => {
		headers.push(["set-cookie", value]);
	});
	return headers;
}
function getHeadersSetCookieAborted(pageContext) {
	return pageContext.pageContextsAborted.flatMap((pageContextAborted) => {
		const { headersResponse } = pageContextAborted;
		return (headersResponse?.getSetCookie() ?? []).map((value) => ["set-cookie", value]);
	});
}
async function resolveHeadersResponseEarly(pageContext) {
	const headersResponse = await resolveHeadersResponseConfig(pageContext);
	if (!headersResponse.get("Cache-Control")) {
		const cacheControl = getCacheControl(pageContext.pageId, pageContext._globalContext._pageConfigs);
		if (cacheControl) headersResponse.set("Cache-Control", cacheControl);
	}
	addCspResponseHeader(pageContext, headersResponse);
	return { headersResponse };
}
async function resolveHeadersResponseConfig(pageContext) {
	const headersMerged = new Headers();
	await Promise.all((pageContext.config.headersResponse ?? []).map(async (headers) => {
		let headersInit;
		if (isCallable$1(headers)) headersInit = await headers(getPageContextPublicServer(pageContext));
		else headersInit = headers;
		new Headers(headersInit).forEach((value, key) => {
			headersMerged.append(key, value);
		});
	}));
	return headersMerged;
}
const contentTypeJson = "application/json";
const contentTypeHtml = "text/html;charset=utf-8";
const htmlFallbackLog = "This HTML was generated by Vike.";
async function createHttpResponsePageHtml(htmlRender, renderHook, pageContext) {
	const statusCode = getStatusCode(pageContext);
	const earlyHints = getEarlyHints(await pageContext.__getPageAssets());
	const headers = resolveHeadersResponseFinal(pageContext, statusCode);
	return createHttpResponse(statusCode, contentTypeHtml, headers, htmlRender, earlyHints, renderHook);
}
function createHttpResponsePageContent(content, renderHook, pageContext) {
	const statusCode = getStatusCode(pageContext);
	const headers = resolveHeadersResponseFinal(pageContext, statusCode);
	if (!headers.some(([k]) => k.toLowerCase() === "content-type")) headers.push(["Content-Type", getContentTypeFromUrl(pageContext.urlOriginal) ?? "application/octet-stream"]);
	return createHttpResponseCommon(statusCode, headers, content, [], renderHook);
}
function getStatusCode(pageContext) {
	let statusCode = pageContext.abortStatusCode;
	if (!statusCode) {
		const isError = !pageContext.pageId || isErrorPage(pageContext.pageId, pageContext._globalContext._pageConfigs);
		if (pageContext.errorWhileRendering) assert$1(isError);
		if (!isError) {
			assert$1(pageContext.is404 === null);
			statusCode = 200;
		} else {
			assert$1(pageContext.is404 === true || pageContext.is404 === false);
			statusCode = pageContext.is404 ? 404 : 500;
		}
	}
	return statusCode;
}
function createHttpResponse404(errMsg404) {
	return createHttpResponse(404, contentTypeHtml, [], getHtmlFallback(`<p>${errMsg404}.</p>`));
}
function createHttpResponseBaseIsMissing(urlOriginal, baseServer2) {
	return createHttpResponse(500, contentTypeHtml, [], `
<h1>Error: Base URL is missing</h1>
<p>
  <a href="https://vike.dev/renderPage"><code>renderPage(pageContextInit)</code></a> called with <code>pageContextInit.urlOriginal===${JSON.stringify(urlOriginal)}</code> which doesn't start with the Base URL <code>${baseServer2}</code>.
</p>
<p>
  See <a href="https://vike.dev/base-url#setup">vike.dev/base-url#setup</a> for how to properly setup your server while using a Base URL.
</p>
<style>
  code {
    font-family: monospace;
    background-color: #eaeaea;
    padding: 3px 5px;
    border-radius: 4px;
  }
</style>
`);
}
function createHttpResponseErrorFallback(pageContext) {
	return createHttpResponseError_((() => {
		if (getErrorPageId(pageContext._globalContext._pageFilesAll, pageContext._globalContext._pageConfigs)) return "the error page (https://vike.dev/error-page) couldn't be rendered (for example if an error occurred while rendering the error page)";
		else return "no error page (https://vike.dev/error-page) is defined, make sure to create one";
	})(), getHeadersSetCookieAborted(pageContext));
}
function createHttpResponseErrorFallback_noGlobalContext() {
	return createHttpResponseError_("no error page (https://vike.dev/error-page) could be rendered", []);
}
function createHttpResponseError_(reason, headers) {
	return createHttpResponse(500, contentTypeHtml, headers, getHtmlFallback("<p>An error occurred.</p>", `${htmlFallbackLog} Vike returned this HTML because ${reason}.`));
}
function createHttpResponseErrorFallbackJson(pageContext) {
	const headers = getHeadersSetCookieAborted(pageContext);
	return createHttpResponse(500, contentTypeJson, headers, stringify({ serverSideError: true }));
}
async function createHttpResponsePageJson(pageContextJson, pageContext) {
	const headers = resolveHeadersResponseSetCookie(pageContext);
	headers.push(["Content-Type", contentTypeJson]);
	return createHttpResponseCommon(200, headers, pageContextJson);
}
function createHttpResponseRedirect({ url: url2, statusCode }, pageContextInit) {
	assert$1(url2);
	assert$1(statusCode);
	assert$1(300 <= statusCode && statusCode <= 399);
	const headers = [["Location", url2], ...resolveHeadersResponseSetCookie(pageContextInit)];
	return createHttpResponse(statusCode, contentTypeHtml, headers, getHtmlFallback(`<p style="display: none">Redirecting to ${escapeHtml(url2)}</p>`));
}
function getHtmlFallback(bodyHtml, logText = htmlFallbackLog) {
	return `${bodyHtml}<script>console.log(${JSON.stringify(logText)})<\/script>`;
}
function createHttpResponse(statusCode, contentType, headers, htmlRender, earlyHints, renderHook) {
	headers.push(["Content-Type", contentType]);
	assert$1(renderHook || typeof htmlRender === "string");
	return createHttpResponseCommon(statusCode, headers, htmlRender, earlyHints, renderHook);
}
function createHttpResponseCommon(statusCode, headers, htmlRender, earlyHints = [], renderHook = null) {
	const contentType = headers.find(([k]) => k.toLowerCase() === "content-type")?.[1];
	return {
		statusCode,
		headers,
		get contentType() {
			assertWarning(false, "pageContext.httpResponse.contentType is deprecated and will be removed in the next major release. Use pageContext.httpResponse.headers instead, see https://vike.dev/migration/0.4.134", { onlyOnce: true });
			return contentType;
		},
		earlyHints,
		get body() {
			return getHttpResponseBody(htmlRender, renderHook);
		},
		...getHttpResponseBodyStreamHandlers(htmlRender, renderHook)
	};
}
function getPageFilesClientSide(pageFilesAll, pageId) {
	return determine(pageFilesAll, pageId, true);
}
function getPageFilesServerSide(pageFilesAll, pageId) {
	return determine(pageFilesAll, pageId, false);
}
function determine(pageFilesAll, pageId, envIsClient) {
	const env2 = envIsClient ? "CLIENT_ONLY" : "SERVER_ONLY";
	const pageFilesRelevant = pageFilesAll.filter((p2) => p2.isRelevant(pageId) && p2.fileType !== ".page.route").sort(getPageFilesSorter(envIsClient, pageId));
	const getPageIdFile = (iso) => {
		const files = pageFilesRelevant.filter((p2) => p2.pageId === pageId && p2.isEnv(iso ? "CLIENT_AND_SERVER" : env2));
		assertUsage$1(files.length <= 1, `Merge the following files into a single file: ${files.map((p2) => p2.filePath).join(" ")}`);
		const pageIdFile = files[0];
		assert$1(pageIdFile === void 0 || !pageIdFile.isDefaultPageFile);
		return pageIdFile;
	};
	const pageIdFileEnv = getPageIdFile(false);
	const pageIdFileIso = getPageIdFile(true);
	const getRendererFile = (iso) => pageFilesRelevant.filter((p2) => p2.isRendererPageFile && p2.isEnv(iso ? "CLIENT_AND_SERVER" : env2))[0];
	const rendererFileEnv = getRendererFile(false);
	const rendererFileIso = getRendererFile(true);
	return [
		pageIdFileEnv,
		pageIdFileIso,
		...pageFilesRelevant.filter((p2) => p2.isDefaultPageFile && !p2.isRendererPageFile && (p2.isEnv(env2) || p2.isEnv("CLIENT_AND_SERVER"))),
		rendererFileEnv,
		rendererFileIso
	].filter(isNotNullish);
}
function getPageFilesSorter(envIsClient, pageId) {
	const env2 = envIsClient ? "CLIENT_ONLY" : "SERVER_ONLY";
	const e1First = -1;
	const e2First = 1;
	const noOrder = 0;
	return (e1, e2) => {
		if (!e1.isDefaultPageFile && e2.isDefaultPageFile) return e1First;
		if (!e2.isDefaultPageFile && e1.isDefaultPageFile) return e2First;
		{
			const e1_isRenderer = e1.isRendererPageFile;
			const e2_isRenderer = e2.isRendererPageFile;
			if (!e1_isRenderer && e2_isRenderer) return e1First;
			if (!e2_isRenderer && e1_isRenderer) return e2First;
			assert$1(e1_isRenderer === e2_isRenderer);
		}
		{
			const e1_distance = getPathDistance(pageId, e1.filePath);
			const e2_distance = getPathDistance(pageId, e2.filePath);
			if (e1_distance < e2_distance) return e1First;
			if (e2_distance < e1_distance) return e2First;
			assert$1(e1_distance === e2_distance);
		}
		if (e1.isEnv(env2) && e2.isEnv("CLIENT_AND_SERVER")) return e1First;
		if (e2.isEnv(env2) && e1.isEnv("CLIENT_AND_SERVER")) return e2First;
		return noOrder;
	};
}
function getPathDistance(pathA, pathB) {
	let idx = 0;
	for (; idx < pathA.length && idx < pathB.length; idx++) if (pathA[idx] !== pathB[idx]) break;
	const pathAWithoutCommon = pathA.slice(idx);
	const pathBWithoutCommon = pathB.slice(idx);
	return pathAWithoutCommon.split("/").length + pathBWithoutCommon.split("/").length;
}
function getExportNames(p2) {
	if (p2.fileType === ".css") return [];
	if (p2.exportNames) return p2.exportNames;
	assert$1(p2.fileExports, p2.filePath);
	return Object.keys(p2.fileExports);
}
function analyzeExports({ pageFilesClientSide, pageFilesServerSide, pageId }) {
	return {
		isHtmlOnly: isHtmlOnly(),
		isClientRouting: isClientRouting()
	};
	function isHtmlOnly() {
		if (pageFilesServerSide.some((p2) => p2.pageId === pageId && p2.fileType === ".page")) {
			assertClientSideRenderHook();
			return false;
		}
		if (!pageFilesServerSide.some((p2) => p2.pageId === pageId && p2.fileType === ".page.server")) return false;
		if (pageFilesClientSide.some((p2) => p2.pageId === pageId && p2.fileType === ".page.client" && getExportNames(p2).includes("render"))) return false;
		return true;
	}
	function assertClientSideRenderHook() {
		assertUsage$1(pageFilesClientSide.some((p2) => {
			return getExportNames(p2).includes("render");
		}), [
			"No client-side `render()` hook found.",
			"See https://vike.dev/render-modes for more information.",
			["Loaded client-side page files (none of them `export { render }`):", ...pageFilesClientSide.map((p2, i) => ` (${i + 1}): ${p2.filePath}`)].join("\n")
		].join(" "));
	}
	function isClientRouting() {
		return pageFilesClientSide.some((p2) => {
			return getExportNames(p2).includes("clientRouting");
		});
	}
}
function determineClientEntry({ pageFilesClientSide, pageFilesServerSide, isHtmlOnly, isClientRouting }) {
	let clientEntries = [];
	const pageFilesServerSideOnly = pageFilesServerSide.filter((p2) => !pageFilesClientSide.includes(p2));
	const clientDependencies = [];
	clientDependencies.push(...pageFilesClientSide.map((p2) => ({
		id: p2.filePath,
		onlyAssets: false,
		eagerlyImported: false
	})));
	clientDependencies.push(...pageFilesServerSideOnly.map((p2) => ({
		id: p2.filePath,
		onlyAssets: true,
		eagerlyImported: false
	})));
	if (isHtmlOnly) clientEntries = pageFilesClientSide.map((p2) => p2.filePath);
	else {
		const clientEntry = getVikeClientEntry(isClientRouting);
		clientDependencies.push({
			id: clientEntry,
			onlyAssets: false,
			eagerlyImported: false
		});
		clientEntries = [clientEntry];
	}
	return {
		clientEntries,
		clientDependencies
	};
}
function getVikeClientEntry(isClientRouting) {
	return isClientRouting ? "@@vike/dist/client/runtime-client-routing/entry.js" : "@@vike/dist/client/runtime-server-routing/entry.js";
}
function analyzePageClientSide(pageFilesAll, pageId) {
	let pageFilesClientSide = getPageFilesClientSide(pageFilesAll, pageId);
	const pageFilesServerSide = getPageFilesServerSide(pageFilesAll, pageId);
	const { isHtmlOnly, isClientRouting } = analyzeExports({
		pageFilesClientSide,
		pageFilesServerSide,
		pageId
	});
	if (isHtmlOnly) {
		pageFilesClientSide = pageFilesClientSide.filter((p2) => p2.isEnv("CLIENT_ONLY") && !getExportNames(p2).includes("render"));
		pageFilesClientSide = removeOverriddenPageFiles(pageFilesClientSide);
	}
	const { clientEntries, clientDependencies } = determineClientEntry({
		pageFilesClientSide,
		pageFilesServerSide,
		isHtmlOnly,
		isClientRouting
	});
	return {
		isHtmlOnly,
		isClientRouting,
		clientEntries,
		clientDependencies,
		pageFilesClientSide,
		pageFilesServerSide
	};
}
async function analyzePageClientSideInit(pageFilesAll, pageId, { sharedPageFilesAlreadyLoaded }) {
	const pageFilesClientSide = getPageFilesClientSide(pageFilesAll, pageId);
	await Promise.all(pageFilesClientSide.map(async (p2) => {
		assert$1(p2.isEnv("CLIENT_ONLY") || p2.isEnv("CLIENT_AND_SERVER"));
		if (p2.isEnv("CLIENT_AND_SERVER")) return;
		await p2.loadExportNames?.();
	}));
}
function removeOverriddenPageFiles(pageFilesClientSide) {
	const pageFilesClientSide_ = [];
	for (const p2 of pageFilesClientSide) {
		pageFilesClientSide_.push(p2);
		if (getExportNames(p2).includes("overrideDefaultPages")) break;
	}
	return pageFilesClientSide_;
}
assertIsNotBrowser();
function isImportNpmPackage(str, { cannotBePathAlias }) {
	assert$1(cannotBePathAlias);
	return isImportNpmPackageOrPathAlias(str);
}
function isImportNpmPackageOrPathAlias(str) {
	return parseNpmPackage(str) !== null;
}
function assertImportIsNpmPackage(str) {
	assert$1(isImportNpmPackage(str, { cannotBePathAlias: true }), str);
}
function parseNpmPackage(str) {
	if (!str) return null;
	let scope = null;
	if (str.startsWith("@")) {
		if (!str.includes("/")) return null;
		const [scope_, ...rest] = str.split("/");
		scope = scope_;
		str = rest.join("/");
		if (!str) return null;
		if (scope === "@" || invalid(scope.slice(1))) return null;
	}
	const [name, ...importPathParts] = str.split("/");
	if (!name || invalid(name)) return null;
	const importPath = importPathParts.length === 0 ? null : importPathParts.join("/");
	return {
		pkgName: scope ? `${scope}/${name}` : name,
		importPath
	};
}
function invalid(s) {
	const firstLetter = s[0];
	if (!firstLetter || !/[a-z0-9]/.test(firstLetter)) return true;
	if (/[^a-z0-9_\-\.]/.test(s)) return true;
	return false;
}
function prependEntriesDir(entryName) {
	if (entryName.startsWith("/")) entryName = entryName.slice(1);
	assert$1(!entryName.startsWith("/"));
	assert$1(entryName);
	entryName = `entries/${entryName}`;
	return entryName;
}
function getManifestEntry(id, assetsManifest) {
	const debugInfo = getDebugInfo(id, assetsManifest);
	if (id.startsWith("@@vike/")) {
		const { manifestKey: manifestKey2, manifestEntry: manifestEntry2 } = findEntryWithKeyEnd(slice(id, 6, 0), assetsManifest, id);
		assert$1(manifestEntry2 && manifestKey2, debugInfo);
		return {
			manifestEntry: manifestEntry2,
			manifestKey: manifestKey2
		};
	}
	const virtualFile = parseVirtualFileId(id);
	if (virtualFile && virtualFile.type === "page-entry") {
		{
			const manifestKey3 = id;
			const manifestEntry3 = assetsManifest[manifestKey3];
			if (manifestEntry3) return {
				manifestEntry: manifestEntry3,
				manifestKey: manifestKey3
			};
		}
		const { manifestKey: manifestKey2, manifestEntry: manifestEntry2 } = getEntryWithKeyEnd(id, assetsManifest, id);
		assert$1(manifestEntry2, debugInfo);
		return {
			manifestEntry: manifestEntry2,
			manifestKey: manifestKey2
		};
	}
	if (id.startsWith("/")) {
		const manifestKey2 = id.slice(1);
		let manifestEntry2 = assetsManifest[manifestKey2];
		assert$1(manifestEntry2, debugInfo);
		return {
			manifestEntry: manifestEntry2,
			manifestKey: manifestKey2
		};
	}
	assertImportIsNpmPackage(id);
	const found = Object.entries(assetsManifest).find(([, e]) => e.name === prependEntriesDir(id));
	assert$1(found);
	const [manifestKey, manifestEntry] = found;
	return {
		manifestEntry,
		manifestKey
	};
}
function findEntryWithKeyEnd(manifestKeyEnd, assetsManifest, id) {
	const debugInfo = getDebugInfo(id, assetsManifest, manifestKeyEnd);
	assert$1(manifestKeyEnd.startsWith("/"), debugInfo);
	const manifestKeys = [];
	for (const manifestKey2 in assetsManifest) if (manifestKey2.endsWith(manifestKeyEnd)) manifestKeys.push(manifestKey2);
	const manifestKeysRelative = manifestKeys.filter((k) => k.startsWith("../"));
	assert$1(manifestKeysRelative.length <= 1, debugInfo);
	const manifestKey = manifestKeysRelative[0] ?? manifestKeys[0] ?? null;
	if (!manifestKey) return {
		manifestEntry: null,
		manifestKey: null
	};
	return {
		manifestEntry: assetsManifest[manifestKey],
		manifestKey
	};
}
function getEntryWithKeyEnd(manifestKeyEnd, assetsManifest, id) {
	const debugInfo = getDebugInfo(id, assetsManifest, manifestKeyEnd);
	const manifestKeys = [];
	for (const manifestKey2 in assetsManifest) if (manifestKey2.endsWith(manifestKeyEnd)) manifestKeys.push(manifestKey2);
	assert$1(manifestKeys.length <= 1, debugInfo);
	const manifestKey = manifestKeys[0];
	if (!manifestKey) return {
		manifestEntry: null,
		manifestKey: null
	};
	return {
		manifestEntry: assetsManifest[manifestKey],
		manifestKey
	};
}
function getDebugInfo(id, assetsManifest, manifestKeyEnd) {
	const manifestKeys = Object.keys(assetsManifest);
	if (manifestKeyEnd === void 0) return {
		manifestKeys,
		id
	};
	else return {
		manifestKeys,
		manifestKeyEnd,
		id
	};
}
function retrievePageAssetsProd(assetsManifest, clientDependencies, clientEntries, config) {
	return {
		clientEntriesSrc: clientEntries.map((clientEntry) => getClientEntrySrcProd(clientEntry, assetsManifest)),
		assetUrls: getAssetsUrl(clientDependencies, assetsManifest, config)
	};
}
function getClientEntrySrcProd(clientEntry, assetsManifest) {
	const { manifestEntry } = getManifestEntry(clientEntry, assetsManifest);
	assert$1(manifestEntry.isEntry || manifestEntry.isDynamicEntry || clientEntry.endsWith(".css"), { clientEntry });
	let { file } = manifestEntry;
	assert$1(!file.startsWith("/"));
	return "/" + file;
}
function getAssetsUrl(clientDependencies, assetsManifest, config) {
	const includeAssetsImportedByServer = resolveIncludeAssetsImportedByServer(config);
	let assetUrls = /* @__PURE__ */ new Set();
	assert$1(assetsManifest);
	const visistedAssets = /* @__PURE__ */ new Set();
	clientDependencies.forEach(({ id, onlyAssets, eagerlyImported }) => {
		if (eagerlyImported) return;
		if (includeAssetsImportedByServer && onlyAssets && id.includes(".page.server.") && !isImportNpmPackage(id, { cannotBePathAlias: true })) id = extractAssetsAddQuery(id);
		const { manifestKey } = getManifestEntry(id, assetsManifest);
		collectAssets(manifestKey, assetUrls, visistedAssets, assetsManifest, onlyAssets);
	});
	collectSingleStyle(assetUrls, assetsManifest);
	return Array.from(assetUrls);
}
function collectAssets(manifestKey, assetUrls, visistedAssets, assetsManifest, onlyCollectStaticAssets) {
	if (visistedAssets.has(manifestKey)) return;
	visistedAssets.add(manifestKey);
	const manifestEntry = assetsManifest[manifestKey];
	assert$1(manifestEntry, { manifestKey });
	const { file } = manifestEntry;
	if (!onlyCollectStaticAssets) assetUrls.add(`/${file}`);
	const { imports = [], assets = [], css = [] } = manifestEntry;
	for (const manifestKey2 of imports) {
		assert$1(assetsManifest[manifestKey2]);
		collectAssets(manifestKey2, assetUrls, visistedAssets, assetsManifest, onlyCollectStaticAssets);
	}
	for (const cssAsset of css) assetUrls.add(`/${cssAsset}`);
	for (const asset of assets) assetUrls.add(`/${asset}`);
}
function collectSingleStyle(assetUrls, assetsManifest) {
	const style = assetsManifest["style.css"];
	if (style && Object.values(assetsManifest).filter((asset) => asset.file.endsWith(".css")).length === 1) assetUrls.add(`/${style.file}`);
}
function resolveIncludeAssetsImportedByServer(config) {
	return config.includeAssetsImportedByServer ?? true;
}
const styleFileRE = /\.(css|less|sass|scss|styl|stylus|pcss|postcss)($|\?)/;
const globalObject$2 = /* @__PURE__ */ getGlobalObject("getPageAssets/retrievePageAssetsDev.ts", { getClientEntrySrcDev: null });
async function retrievePageAssetsDev(viteDevServer, clientDependencies, clientEntries) {
	return {
		clientEntriesSrc: clientEntries.map((clientEntry) => globalObject$2.getClientEntrySrcDev(clientEntry, viteDevServer)),
		assetUrls: await getAssetUrls(clientDependencies, viteDevServer)
	};
}
async function getAssetUrls(clientDependencies, viteDevServer) {
	const assetUrls = /* @__PURE__ */ new Set();
	await Promise.all(clientDependencies.map(async ({ id }) => {
		if (id.startsWith("@@vike")) return;
		assert$1(id);
		const virtualFile = parseVirtualFileId(id);
		assert$1(!virtualFile || virtualFile.type !== "global-entry");
		const { moduleGraph } = viteDevServer;
		const [_, graphId] = await moduleGraph.resolveUrl(id);
		assert$1(graphId, { id });
		const mod2 = moduleGraph.getModuleById(graphId);
		if (!mod2) return;
		assert$1(mod2, { id });
		collectCss(mod2, assetUrls, /* @__PURE__ */ new Set());
	}));
	return Array.from(assetUrls);
}
function collectCss(mod2, styleUrls, visitedModules, importer) {
	assert$1(mod2);
	if (!mod2.url) return;
	if (visitedModules.has(mod2.url)) return;
	visitedModules.add(mod2.url);
	const virtualFile = parseVirtualFileId(mod2.id || mod2.url);
	if (virtualFile && virtualFile.type === "global-entry") return;
	if (isStyle(mod2) && (!importer || !isStyle(importer))) {
		if (mod2.url.startsWith("/")) styleUrls.add(mod2.url);
		else if (mod2.url.startsWith("\0")) styleUrls.add(`/@id/__x00__${mod2.url.substring(1)}`);
		else styleUrls.add(`/@id/${mod2.url}`);
	}
	mod2.importedModules.forEach((dep) => {
		collectCss(dep, styleUrls, visitedModules, mod2);
	});
}
function isStyle(mod2) {
	return mod2.type === "css" || styleFileRE.test(mod2.url) || mod2.id && /\?vue&type=style/.test(mod2.id);
}
function inferMediaType(href) {
	if (styleFileRE.test(href)) return {
		mediaType: "text/css",
		assetType: "style"
	};
	if (isScriptFile(href)) return {
		mediaType: "text/javascript",
		assetType: "script"
	};
	if (href.endsWith(".png")) return {
		assetType: "image",
		mediaType: "image/png"
	};
	if (href.endsWith(".webp")) return {
		assetType: "image",
		mediaType: "image/webp"
	};
	if (href.endsWith(".jpg") || href.endsWith(".jpeg")) return {
		assetType: "image",
		mediaType: "image/jpeg"
	};
	if (href.endsWith(".gif")) return {
		assetType: "image",
		mediaType: "image/gif"
	};
	if (href.endsWith(".svg")) return {
		assetType: "image",
		mediaType: "image/svg+xml"
	};
	if (href.endsWith(".avif")) return {
		assetType: "image",
		mediaType: "image/avif"
	};
	if (href.endsWith(".ttf")) return {
		assetType: "font",
		mediaType: "font/ttf"
	};
	if (href.endsWith(".woff")) return {
		assetType: "font",
		mediaType: "font/woff"
	};
	if (href.endsWith(".woff2")) return {
		assetType: "font",
		mediaType: "font/woff2"
	};
	if (href.endsWith(".mp4")) return {
		assetType: "video",
		mediaType: "video/mp4"
	};
	if (href.endsWith(".webm")) return {
		assetType: "video",
		mediaType: "video/webm"
	};
	if (href.endsWith(".ogv")) return {
		assetType: "video",
		mediaType: "video/ogg"
	};
	if (href.endsWith(".mpeg") || href.endsWith(".mpg")) return {
		assetType: "video",
		mediaType: "video/mpeg"
	};
	if (href.endsWith(".avi")) return {
		assetType: "video",
		mediaType: "video/x-msvideo"
	};
	if (href.endsWith(".mov") || href.endsWith(".qt")) return {
		assetType: "video",
		mediaType: "video/quicktime"
	};
	if (href.endsWith(".mp3")) return {
		assetType: "audio",
		mediaType: "audio/mpeg"
	};
	if (href.endsWith(".wav")) return {
		assetType: "audio",
		mediaType: "audio/wav"
	};
	if (href.endsWith(".ogg")) return {
		assetType: "audio",
		mediaType: "audio/ogg"
	};
	if (href.endsWith(".m4a")) return {
		assetType: "audio",
		mediaType: "audio/aac"
	};
	if (href.endsWith("midi") || href.endsWith(".mid")) return {
		assetType: "audio",
		mediaType: "audio/midi"
	};
	if (href.endsWith(".flac")) return {
		assetType: "audio",
		mediaType: "audio/flac"
	};
	return null;
}
async function sortPageAssetsForEarlyHintsHeader(pageAssets, isProduction) {
	pageAssets.sort(higherFirst(({ assetType }) => {
		if (!isProduction && assetType === "script") return 1;
		let priority = 0;
		if (assetType === "style") return priority;
		priority--;
		if (assetType === "font") return priority;
		priority--;
		if (assetType === "image") return priority;
		priority--;
		if (assetType === "video") return priority;
		priority--;
		if (assetType === "audio") return priority;
		priority--;
		if (assetType !== "script") return priority;
		priority--;
		return priority;
	}));
}
assertIsNotBrowser();
function toPosixPath(path) {
	const pathPosix = path.split("\\").join("/");
	assertPosixPath(pathPosix);
	return pathPosix;
}
function assertPosixPath(path) {
	const errMsg = (msg) => `Not a posix path: ${msg}`;
	assert$1(path !== null, errMsg("null"));
	assert$1(typeof path === "string", errMsg(`typeof path === ${JSON.stringify(typeof path)}`));
	assert$1(path !== "", errMsg("(empty string)"));
	assert$1(path);
	assert$1(!path.includes("\\"), errMsg(path));
}
async function getPageAssets(pageContext, clientDependencies, clientEntries) {
	const globalContext = pageContext._globalContext;
	const { _isProduction: isProduction } = globalContext;
	const isDev = !isProduction;
	const { assetUrls, clientEntriesSrc } = isDev ? !globalContext._viteDevServer ? await getViteRPC().retrievePageAssetsDevRPC(clientDependencies, clientEntries) : await retrievePageAssetsDev(globalContext._viteDevServer, clientDependencies, clientEntries) : retrievePageAssetsProd(globalContext.assetsManifest, clientDependencies, clientEntries, globalContext.config);
	const integrities = pageContext.config.csp?.sri ? new Map(Object.values(globalContext.assetsManifest ?? {}).map((entry) => [`/${entry.file}`, entry.integrity])) : null;
	let pageAssets = [];
	unique([...clientEntriesSrc, ...assetUrls]).forEach((src) => {
		const { mediaType = null, assetType = null } = inferMediaType(src) || {};
		if (isDev && assetType === "style") {
			if (src.endsWith("?inline")) return;
			src = src + "?direct";
		}
		const isEntry = clientEntriesSrc.includes(src) || assetType === "style";
		pageAssets.push({
			src,
			assetType,
			mediaType,
			isEntry,
			integrity: integrities?.get(src) ?? null
		});
	});
	pageAssets.forEach(({ src }) => {
		assert$1(1 === pageAssets.filter((p2) => p2.src === src).length);
	});
	pageAssets = pageAssets.map((pageAsset) => {
		const baseServerAssets = pageContext._baseAssets || pageContext._baseServer;
		pageAsset.src = prependBase(toPosixPath(pageAsset.src), baseServerAssets);
		return pageAsset;
	});
	await sortPageAssetsForEarlyHintsHeader(pageAssets, isProduction);
	return pageAssets;
}
function findPageConfig(pageConfigs, pageId) {
	const result = pageConfigs.filter((p2) => p2.pageId === pageId);
	assert$1(result.length <= 1);
	return result[0] ?? null;
}
function analyzeClientSide(pageConfig, pageFilesAll, pageId) {
	if (pageConfig) {
		const isClientRouting = getConfigValueRuntime(pageConfig, "clientRouting", "boolean")?.value ?? false;
		return {
			isClientRuntimeLoaded: getConfigValueRuntime(pageConfig, "isClientRuntimeLoaded", "boolean")?.value ?? false,
			isClientRouting
		};
	} else {
		const { isHtmlOnly, isClientRouting } = analyzePageClientSide(pageFilesAll, pageId);
		return {
			isClientRuntimeLoaded: !isHtmlOnly,
			isClientRouting
		};
	}
}
function analyzePage(pageContext) {
	const { pageId, _pageConfig: pageConfig, _globalContext: globalContext } = pageContext;
	const { _pageFilesAll: pageFilesAll } = globalContext;
	if (pageConfig) {
		const { isClientRuntimeLoaded, isClientRouting } = analyzeClientSide(pageConfig, pageFilesAll, pageId);
		const clientEntries = [];
		const clientFilePath = getConfigValueRuntime(pageConfig, "client", "string")?.value ?? null;
		if (clientFilePath) clientEntries.push(clientFilePath);
		if (isClientRuntimeLoaded) clientEntries.push(getVikeClientEntry(isClientRouting));
		const clientDependencies = [];
		clientDependencies.push({
			id: generateVirtualFileId({
				type: "page-entry",
				pageId: pageConfig.pageId,
				environmentName: "client"
			}),
			onlyAssets: isClientRuntimeLoaded ? false : true,
			eagerlyImported: false
		});
		if (!globalContext._isProduction) clientDependencies.push({
			id: generateVirtualFileId({
				type: "page-entry",
				pageId: pageConfig.pageId,
				environmentName: "server"
			}),
			onlyAssets: true,
			eagerlyImported: false
		});
		clientEntries.forEach((clientEntry) => {
			clientDependencies.push({
				id: clientEntry,
				onlyAssets: false,
				eagerlyImported: false
			});
		});
		return {
			isHtmlOnly: !isClientRuntimeLoaded,
			isClientRouting,
			clientEntries,
			clientDependencies,
			pageFilesClientSide: [],
			pageFilesServerSide: []
		};
	} else return analyzePageClientSide(pageFilesAll, pageId);
}
async function loadAndParseVirtualFilePageEntry(pageConfig, isDev) {
	if ("isPageEntryLoaded" in pageConfig && !isDev) return pageConfig;
	const { moduleId, moduleExportsPromise } = pageConfig.loadVirtualFilePageEntry();
	const moduleExports = await moduleExportsPromise;
	assertVirtualFileExports(moduleExports, () => "configValuesSerialized" in moduleExports, moduleId);
	const virtualFileExportsPageEntry = moduleExports;
	let configValues;
	try {
		configValues = parseVirtualFileExportsPageEntry(virtualFileExportsPageEntry);
	} catch (e) {
		if (!(e instanceof ReferenceError) && !(e instanceof TypeError)) throw e;
		await new Promise((resolve) => setTimeout(resolve));
		configValues = parseVirtualFileExportsPageEntry(virtualFileExportsPageEntry);
	}
	Object.assign(pageConfig.configValues, configValues);
	objectAssign(pageConfig, { isPageEntryLoaded: true });
	return pageConfig;
}
function parseVirtualFileExportsPageEntry(virtualFileExportsPageEntry) {
	return parseConfigValuesSerialized(virtualFileExportsPageEntry.configValuesSerialized);
}
const suffixes = [
	...[
		"server",
		"client",
		"ssr"
	],
	"shared",
	"clear",
	"default"
];
function getFileSuffixes(fileName) {
	return suffixes.filter((suffix) => fileName.includes(`.${suffix}.`));
}
async function execHookServer(hookName, pageContext) {
	const allHooks = getHooksFromPageContextNew(hookName, pageContext);
	return await execHookList(!pageContext._isPageContextJsonRequest ? allHooks : allHooks.filter((hook) => !getFileSuffixes(hook.hookFilePath).includes("ssr")), pageContext, getPageContextPublicServer);
}
async function loadPageContextEnvironments(pageContext) {
	const environmentEntries = pageContext._globalContext._environmentEntries;
	return { environments: Object.fromEntries(await Promise.all(Object.entries(environmentEntries).map(async ([environmentName, environmentEntry]) => {
		const pageContextConfigEnv = await loadPageContextConfig(pageContext, environmentName, environmentEntry);
		return [environmentName, {
			config: pageContextConfigEnv.config,
			pageContext: getPageContextEnvView(getPageContextPublicServer(pageContext), pageContextConfigEnv)
		}];
	}))) };
}
function getPageContextEnvView(pageContext, pageContextConfig) {
	return new Proxy(pageContext, { get(target, prop) {
		if (prop === "Page") return pageContextConfig.exports.Page;
		if (prop in pageContextConfig) return pageContextConfig[prop];
		return Reflect.get(target, prop);
	} });
}
async function loadPageContextConfig(pageContext, environmentName, environmentEntry) {
	const globalContext = pageContext._globalContext;
	const { pageConfigs, pageConfigGlobal } = await importEnvironmentEntry(globalContext, environmentName, environmentEntry);
	const pageConfig = findPageConfig(pageConfigs, pageContext.pageId);
	assert$1(pageConfig);
	return resolvePageContextConfig([], await loadAndParseVirtualFilePageEntry(pageConfig, !globalContext._isProduction), pageConfigGlobal);
}
async function importEnvironmentEntry(globalContext, environmentName, environmentEntry) {
	if (environmentEntry) {
		assert$1(globalContext._isProduction);
		return environmentEntry;
	} else {
		assert$1(!globalContext._isProduction);
		const virtualFileId = generateVirtualFileIdAdditionalEnvironment(environmentName);
		const errMsg = `The Vike environment ${environmentName} should be a server-side environment running in the same runtime (process or worker) as Vike's server`;
		if (globalContext._viteDevServer) {
			const environment = globalContext._viteDevServer.environments[environmentName];
			assertUsage$1(isRunnableDevEnvironment(environment), errMsg);
			return parseGlobalEntryPageConfigs(await environment.runner.import(virtualFileId));
		} else {
			const environmentRunnerImport = getEnvironmentRunnerImport();
			assertUsage$1(environmentRunnerImport, errMsg);
			return parseGlobalEntryPageConfigs(await environmentRunnerImport(environmentName, virtualFileId));
		}
	}
}
function getEnvironmentRunnerImport() {
	return globalThis.__VITE_ENVIRONMENT_RUNNER_IMPORT__;
}
async function loadPageConfigsLazyServerSide(pageContext) {
	objectAssign(pageContext, { _pageConfig: findPageConfig(pageContext._globalContext._pageConfigs, pageContext.pageId) });
	objectAssign(pageContext, await loadPageUserFiles(pageContext));
	updateType(pageContext, await resolvePageContext(pageContext));
	await execHookServer("onCreatePageContext", pageContext);
	return pageContext;
}
async function resolvePageContext(pageContext) {
	const { isHtmlOnly, clientEntries, clientDependencies } = analyzePage(pageContext);
	const passToClient = [];
	const errMsgSuffix = " should be an array of strings.";
	if (!!!pageContext._pageConfig) pageContext.exportsAll.passToClient?.forEach((e) => {
		assertUsage$1(hasProp(e, "exportValue", "string[]"), `${e.exportSource}${errMsgSuffix}`);
		passToClient.push(...e.exportValue);
	});
	else pageContext.from.configsCumulative.passToClient?.values.forEach((v) => {
		const { value, definedAt } = v;
		const errMsg = `+passToClient value defined at ${definedAt}${errMsgSuffix}`;
		assertUsage$1(isArray(value), `+passToClient value defined at ${definedAt} should be an array`);
		const valS = value.map((el) => {
			if (isObject$1(el)) {
				assertWarning(!("once" in el), "The passToClient once setting is deprecated and no longer has any effect. Instead, see the upcoming .once.js suffix (see https://github.com/vikejs/vike/issues/2566 for more information).", { onlyOnce: true });
				assertUsage$1(hasProp(el, "prop", "string"), errMsg);
				return el.prop;
			}
			assertUsage$1(typeof el === "string", errMsg);
			return el;
		});
		passToClient.push(...valS);
	});
	objectAssign(pageContext, await resolvePageContextCspNone(pageContext));
	objectAssign(pageContext, {
		Page: pageContext.exports.Page,
		_isHtmlOnly: isHtmlOnly,
		_passToClient: passToClient
	});
	objectAssign(pageContext, await resolveHeadersResponseEarly(pageContext));
	objectAssign(pageContext, { __getPageAssets: async () => {
		if ("_pageAssets" in pageContext) return pageContext._pageAssets;
		else {
			objectAssign(pageContext, { _pageAssets: await getPageAssets(pageContext, clientDependencies, clientEntries) });
			return pageContext._pageAssets;
		}
	} });
	Object.assign(pageContext, { _getPageAssets: async () => {
		assertWarning(false, "pageContext._getPageAssets() deprecated, see https://vike.dev/preloading", {
			onlyOnce: true,
			showStackTrace: true
		});
		const pageAssetsOldFormat = [];
		(await pageContext.__getPageAssets()).forEach((p2) => {
			if (p2.assetType === "script" && p2.isEntry) pageAssetsOldFormat.push({
				src: p2.src,
				preloadType: null,
				assetType: "script",
				mediaType: p2.mediaType
			});
			pageAssetsOldFormat.push({
				src: p2.src,
				preloadType: p2.assetType,
				assetType: p2.assetType === "style" ? "style" : "preload",
				mediaType: p2.mediaType
			});
		});
		return pageAssetsOldFormat;
	} });
	return pageContext;
}
async function loadPageUserFiles(pageContext) {
	const [{ pageContextAddendum }, pageContextEnvironments] = await Promise.all([
		(async () => {
			const pageFilesServerSide = getPageFilesServerSide(pageContext._pageFilesAll, pageContext.pageId);
			const isDev = !pageContext._globalContext._isProduction;
			const pageConfigLoaded = !pageContext._pageConfig ? null : await loadAndParseVirtualFilePageEntry(pageContext._pageConfig, isDev);
			await Promise.all(pageFilesServerSide.map((p2) => p2.loadFile?.()));
			return { pageContextAddendum: resolvePageContextConfig(pageFilesServerSide, pageConfigLoaded, pageContext._globalContext._pageConfigGlobal) };
		})(),
		pageContext._pageConfig && loadPageContextEnvironments(pageContext),
		analyzePageClientSideInit(pageContext._globalContext._pageFilesAll, pageContext.pageId, { sharedPageFilesAlreadyLoaded: true })
	]);
	if (pageContextEnvironments) objectAssign(pageContextAddendum, pageContextEnvironments);
	return pageContextAddendum;
}
function stringifyStringArray(stringList) {
	return "[" + stringList.map((str) => "'" + str + "'").join(", ") + "]";
}
function assertHookReturnedObject(obj, keysExpected, errPrefix) {
	assert$1(!errPrefix.endsWith(" "));
	const keysUnknown = [];
	const keys = Object.keys(obj);
	for (const key of keys) if (!keysExpected.includes(key)) keysUnknown.push(key);
	assertUsage$1(keysUnknown.length === 0, [
		errPrefix,
		"returned an object with following unknown keys:",
		stringifyStringArray(keysUnknown) + ".",
		"Only following keys are allowed:",
		stringifyStringArray(keysExpected) + "."
	].join(" "));
}
async function execHookOnRenderHtml(pageContext) {
	const hook = getRenderHook(pageContext);
	objectAssign(pageContext, { _renderHook: hook });
	const { hookReturn } = await execHookSingleWithReturn(hook, pageContext, getPageContextPublicServer);
	const onErrorWhileStreaming = (err) => {
		logRuntimeError(err, pageContext);
		if (!pageContext.errorWhileRendering) pageContext.errorWhileRendering = err;
	};
	if (hookReturn === void 0 && pageContext.content !== void 0) return {
		content: await getContent(pageContext.content, onErrorWhileStreaming),
		htmlRender: null,
		renderHook: hook
	};
	const { documentHtml, pageContextProvidedByRenderHook, pageContextPromise, injectFilter } = processHookReturnValue(hookReturn, hook);
	Object.assign(pageContext, pageContextProvidedByRenderHook);
	objectAssign(pageContext, { _pageContextPromise: pageContextPromise });
	const htmlRender = await renderDocumentHtml(documentHtml, pageContext, onErrorWhileStreaming, injectFilter);
	assert$1(typeof htmlRender === "string" || isStream(htmlRender));
	return {
		htmlRender,
		content: null,
		renderHook: hook
	};
}
async function getContent(content, onErrorWhileStreaming) {
	if (typeof content === "string" || content instanceof Uint8Array) return content;
	assertUsage$1(isStreamReadableWeb(content), `${pc.code("pageContext.content")} is a value that isn't a string, a Uint8Array, nor a ReadableStream, see https://vike.dev/pageContext#content`);
	return await awaitFirstChunk(content, onErrorWhileStreaming);
}
function getRenderHook(pageContext) {
	let hookFound;
	{
		let hook;
		let hookName = void 0;
		hook = getHookFromPageContext(pageContext, "onRenderHtml");
		if (hook) hookName = "onRenderHtml";
		else {
			hook = getHookFromPageContext(pageContext, "render");
			if (hook) hookName = "render";
		}
		if (hook) {
			assert$1(hookName);
			const { hookFilePath, hookFn, hookTimeout } = hook;
			hookFound = {
				hookFn,
				hookFilePath,
				hookName,
				hookTimeout
			};
		}
	}
	if (!hookFound) {
		const hookName = pageContext._globalContext._pageConfigs.length > 0 ? "onRenderHtml" : "render";
		assertUsage$1(false, `No ${hookName}() hook found, see https://vike.dev/${hookName}`);
	}
	return hookFound;
}
function processHookReturnValue(hookReturnValue, renderHook) {
	let documentHtml;
	let pageContextPromise = null;
	let pageContextProvidedByRenderHook = null;
	let injectFilter = null;
	const errPrefix = `The ${renderHook.hookName}() hook defined at ${renderHook.hookFilePath}`;
	const errSuffix = `a string generated with ${pc.cyan("escapeInject`<html>...</html>`")} or the value returned by ${pc.cyan("dangerouslySkipEscape()")}, see https://vike.dev/escapeInject`;
	if (typeof hookReturnValue === "string") {
		assertWarning(false, [
			errPrefix,
			`returned a plain JavaScript string which is ${pc.red(pc.bold("dangerous"))}: it should instead return`,
			errSuffix
		].join(" "), { onlyOnce: true });
		hookReturnValue = dangerouslySkipEscape(hookReturnValue);
	}
	if (isDocumentHtml(hookReturnValue)) {
		documentHtml = hookReturnValue;
		return {
			documentHtml,
			pageContextProvidedByRenderHook,
			pageContextPromise,
			injectFilter
		};
	}
	const wrongReturnValue = `should return the value ${pc.cyan("documentHtml")} or an object ${pc.cyan("{ documentHtml }")} where ${pc.cyan("documentHtml")} is ${errSuffix}`;
	assertUsage$1(isObject$1(hookReturnValue), `${errPrefix} ${wrongReturnValue}`);
	assertHookReturnedObject(hookReturnValue, [
		"documentHtml",
		"pageContext",
		"injectFilter"
	], errPrefix);
	assertUsage$1(hookReturnValue.documentHtml, `${errPrefix} returned an object that is missing the ${pc.code("documentHtml")} property: it ${wrongReturnValue}`);
	if (hookReturnValue.injectFilter) {
		assertUsage$1(isCallable$1(hookReturnValue.injectFilter), "injectFilter should be a function");
		injectFilter = hookReturnValue.injectFilter;
	}
	{
		let val = hookReturnValue.documentHtml;
		const errBegin = `${errPrefix} returned ${pc.cyan("{ documentHtml }")}, but ${pc.cyan("documentHtml")}`;
		if (typeof val === "string") {
			assertWarning(false, [
				errBegin,
				`is a plain JavaScript string which is ${pc.bold(pc.red("dangerous"))}: ${pc.cyan("documentHtml")} should be`,
				errSuffix
			].join(" "), { onlyOnce: true });
			val = dangerouslySkipEscape(val);
		}
		assertUsage$1(isDocumentHtml(val), [
			errBegin,
			"should be",
			errSuffix
		].join(" "));
		documentHtml = val;
	}
	if (hookReturnValue.pageContext) {
		const val = hookReturnValue.pageContext;
		const errBegin = `${errPrefix} returned ${pc.cyan("{ pageContext }")}, but ${pc.cyan("pageContext")}`;
		if (isPromise(val) || isCallable$1(val)) {
			assertWarning(!isPromise(val), `${errBegin} is a promise which is deprecated in favor of async functions, see https://vike.dev/streaming#initial-data-after-stream-end`, { onlyOnce: true });
			pageContextPromise = val;
		} else {
			assertUsage$1(isObject$1(val), `${errBegin} should be an object or an async function, see https://vike.dev/streaming#initial-data-after-stream-end`);
			assertPageContextProvidedByUser(val, renderHook);
			pageContextProvidedByRenderHook = val;
		}
	}
	return {
		documentHtml,
		pageContextProvidedByRenderHook,
		pageContextPromise,
		injectFilter
	};
}
function assertOnBeforeRenderHookReturn(hookReturnValue, hookFilePath) {
	if (hookReturnValue === void 0 || hookReturnValue === null) return;
	const errPrefix = `The onBeforeRender() hook defined by ${hookFilePath}`;
	assertUsage$1(isPlainObject(hookReturnValue), `${errPrefix} should return a plain JavaScript object, ${pc.cyan("undefined")}, or ${pc.cyan("null")}`);
	assertHookReturnedObject(hookReturnValue, ["pageContext"], errPrefix);
	if (hookReturnValue.pageContext) assertPageContextProvidedByUser(hookReturnValue["pageContext"], {
		hookName: "onBeforeRender",
		hookFilePath
	});
}
function catchStreamedPromises(value, pageContext) {
	const walked = /* @__PURE__ */ new WeakSet();
	const walk = (value2) => {
		if (typeof value2 !== "object" || value2 === null || walked.has(value2)) return;
		walked.add(value2);
		if (value2 instanceof Promise) value2.then(walk, (err) => logRuntimeError(err, pageContext));
		else if (Array.isArray(value2) || value2 instanceof Map || value2 instanceof Set) value2.forEach(walk);
		else if (!ArrayBuffer.isView(value2)) Object.values(Object.getOwnPropertyDescriptors(value2)).forEach((descriptor) => walk(descriptor.value));
	};
	walk(value);
}
async function execHookDataAndOnBeforeRender(pageContext) {
	if (pageContext._pageContextAlreadyProvidedByOnPrerenderHook) return;
	const dataHook = (await execHookServer("data", pageContext))[0];
	if (dataHook) {
		const pageContextFromHook = { data: dataHook.hookReturn };
		catchStreamedPromises(pageContextFromHook.data, pageContext);
		Object.assign(pageContext, pageContextFromHook);
		if (!pageContext._isPageContextJsonRequest) await execHookServer("onData", pageContext);
	}
	const onBeforeRenderHook = (await execHookServer("onBeforeRender", pageContext))[0];
	if (onBeforeRenderHook) {
		const { hookReturn } = onBeforeRenderHook;
		assertOnBeforeRenderHookReturn(hookReturn, onBeforeRenderHook.hookFilePath);
		const pageContextFromHook = hookReturn?.pageContext;
		Object.assign(pageContext, pageContextFromHook);
	}
}
const errIntro = "The guard() hook defined by";
async function execHookGuard(pageContext, getPageContextPublic) {
	let hook;
	if (pageContext._globalContext._pageFilesAll.length > 0) {
		assert$1(pageContext._globalContext._pageConfigs.length === 0);
		hook = findPageGuard(pageContext.pageId, pageContext._globalContext._pageFilesAll);
	} else hook = getHookFromPageContext(pageContext, "guard");
	if (!hook) return;
	await execHookSingle(hook, pageContext, getPageContextPublic);
}
function findPageGuard(pageId, pageFilesAll) {
	const pageRouteFile = pageFilesAll.find((p2) => p2.pageId === pageId && p2.fileType === ".page.route");
	if (!pageRouteFile) return null;
	const { filePath, fileExports } = pageRouteFile;
	assert$1(fileExports);
	const hookFn = fileExports.guard;
	if (!hookFn) return null;
	const hookFilePath = filePath;
	const hookTimeout = getHookTimeoutDefault("guard");
	assertUsage$1(isCallable$1(hookFn), `${errIntro} ${hookFilePath} should be a function`);
	return {
		hookFn,
		hookName: "guard",
		hookFilePath,
		hookTimeout
	};
}
const globalObject$1 = /* @__PURE__ */ getGlobalObject("server/runtime/asyncHook.ts", {
	asyncLocalStorage: null,
	installPromise: install()
});
async function install() {
	let mod2;
	try {
		mod2 = await import_("node:async_hooks");
	} catch {
		return;
	}
	globalObject$1.asyncLocalStorage = new mod2.AsyncLocalStorage();
}
async function getAsyncLocalStorage() {
	await globalObject$1.installPromise;
	return globalObject$1.asyncLocalStorage;
}
async function renderPageServerAfterRoute(pageContext) {
	assert$1(hasProp(pageContext, "pageId", "string"));
	const isError = pageContext.isErrorPage;
	assert$1(isError === (pageContext.pageId === getErrorPageId(pageContext._globalContext._pageFilesAll, pageContext._globalContext._pageConfigs)));
	updateType(pageContext, await loadPageConfigsLazyServerSide(pageContext));
	const skipGuardAndData = pageContext._skipGuardAndData_experimentalRSC;
	if (typeof skipGuardAndData === "function" ? await skipGuardAndData() : skipGuardAndData);
	else if (!isError) {
		await execHookGuard(pageContext, (pageContext2) => getPageContextPublicServer(pageContext2));
		await execHookDataAndOnBeforeRender(pageContext);
	} else try {
		await execHookDataAndOnBeforeRender(pageContext);
	} catch (err) {
		if (isAbortError(err)) throw err;
		else if (typeof pageContext._isPageContextJsonRequest === "object" && pageContext._isPageContextJsonRequest?.errorPageInfo) throw err;
		else if (!isSameErrorMessage(err, pageContext.errorWhileRendering)) logRuntimeError(err, pageContext);
	}
	if (pageContext._isPageContextJsonRequest) {
		objectAssign(pageContext, { httpResponse: await createHttpResponsePageJson(getPageContextJson(pageContext), pageContext) });
		return pageContext;
	}
	const { htmlRender, content, renderHook } = await execHookOnRenderHtml(pageContext);
	objectAssign(pageContext, { httpResponse: content !== null ? createHttpResponsePageContent(content, renderHook, pageContext) : await createHttpResponsePageHtml(htmlRender, renderHook, pageContext) });
	return pageContext;
}
function normalizeHeaders(headersOriginal) {
	let headersCleaned = headersOriginal;
	if (isObject$1(headersCleaned) && headersCleaned[":method"]) headersCleaned = Object.fromEntries(Object.entries(headersCleaned).filter(([key]) => !key.startsWith(":")));
	const headersStandard = new Headers(headersCleaned);
	return Object.fromEntries(headersStandard.entries());
}
function getPageContextUrlComputed(pageContext) {
	assert$1(typeof pageContext.urlOriginal === "string");
	assertPropertyGetters(pageContext);
	const pageContextUrlComputed = {};
	objectDefineProperty(pageContextUrlComputed, "urlPathname", {
		get: urlPathnameGetter,
		enumerable: true,
		configurable: true
	});
	objectDefineProperty(pageContextUrlComputed, "url", {
		get: urlGetter,
		enumerable: false,
		configurable: true
	});
	objectDefineProperty(pageContextUrlComputed, "urlParsed", {
		get: urlParsedGetter,
		enumerable: true,
		configurable: true
	});
	return pageContextUrlComputed;
}
function getUrlParsed(pageContext) {
	const assertUrlResolved = (src) => assert$1(typeof urlResolved === "string", {
		src,
		urlResolved
	});
	let urlResolved;
	let isBaseToBeRemoved;
	if (pageContext.urlLogical) {
		urlResolved = pageContext.urlLogical;
		isBaseToBeRemoved = false;
		assertUrlResolved(1);
	} else if (pageContext._urlRewrite) {
		urlResolved = pageContext._urlRewrite;
		isBaseToBeRemoved = false;
		assertUrlResolved(2);
	} else {
		urlResolved = pageContext.urlOriginal;
		isBaseToBeRemoved = true;
		assertUrlResolved(3);
	}
	assertUrlResolved(4);
	let urlHandler = pageContext._urlHandler;
	if (!urlHandler) urlHandler = (url2) => url2;
	urlResolved = urlHandler(urlResolved);
	const baseServer2 = !isBaseToBeRemoved ? "/" : pageContext._baseServer;
	return parseUrl(urlResolved, baseServer2);
}
function urlPathnameGetter() {
	const { pathname } = getUrlParsed(this);
	const urlPathname = pathname;
	assert$1(urlPathname.startsWith("/"));
	return urlPathname;
}
function urlGetter() {
	assertWarning(false, "`pageContext.url` is outdated. Use `pageContext.urlPathname`, `pageContext.urlParsed`, or `pageContext.urlOriginal` instead. (See https://vike.dev/migration/0.4.23 for more information.)", {
		onlyOnce: true,
		showStackTrace: true
	});
	return urlPathnameGetter.call(this);
}
function urlParsedGetter() {
	const { isBaseMissing: _, ...urlParsed } = getUrlParsed(this);
	const hashIsAvailable = isBrowser();
	const warnHashNotAvailable = (prop) => {
		assertWarning(hashIsAvailable, `pageContext.urlParsed.${prop} isn't available on the server-side (HTTP requests don't include the URL hash)`, {
			onlyOnce: true,
			showStackTrace: true
		});
	};
	const urlParsedEnhanced = {
		...urlParsed,
		get hash() {
			warnHashNotAvailable("hash");
			return urlParsed.hash;
		},
		get hashOriginal() {
			warnHashNotAvailable("hashOriginal");
			return urlParsed.hashOriginal;
		},
		get hashString() {
			assertWarning(false, "pageContext.urlParsed.hashString has been renamed to pageContext.urlParsed.hashOriginal", {
				onlyOnce: true,
				showStackTrace: true
			});
			warnHashNotAvailable("hashString");
			return urlParsed.hashOriginal;
		},
		get searchString() {
			assertWarning(false, "pageContext.urlParsed.searchString has been renamed to pageContext.urlParsed.searchOriginal", {
				onlyOnce: true,
				showStackTrace: true
			});
			return urlParsed.searchOriginal;
		}
	};
	changeEnumerable(urlParsedEnhanced, "hashString", false);
	changeEnumerable(urlParsedEnhanced, "searchString", false);
	if (!hashIsAvailable) {
		changeEnumerable(urlParsedEnhanced, "hash", false);
		changeEnumerable(urlParsedEnhanced, "hashOriginal", false);
	}
	return urlParsedEnhanced;
}
function createPageContextShared(pageContextCreated, globalConfigPublic) {
	objectAssign(pageContextCreated, globalConfigPublic);
	return pageContextCreated;
}
function createPageContextObject() {
	const pageContext = {
		_isOriginalObject: true,
		isPageContext: true
	};
	changeEnumerable(pageContext, "_isOriginalObject", false);
	return pageContext;
}
function createPageContextServer(pageContextInit, globalContext, args) {
	assert$1(pageContextInit.urlOriginal);
	const pageContext = createPageContextBase(pageContextInit, args.isPrerendering, args.requestId);
	objectAssign(pageContext, {
		_globalContext: globalContext,
		_pageFilesAll: globalContext._pageFilesAll,
		_baseServer: globalContext.baseServer,
		_baseAssets: globalContext.baseAssets,
		_pageContextInit: pageContextInit,
		_urlHandler: args.isPrerendering ? null : args.urlHandler,
		_isPageContextJsonRequest: args.isPrerendering ? null : args.isPageContextJsonRequest,
		isClientSideNavigation: args.isPrerendering ? false : !!args.isPageContextJsonRequest
	});
	objectAssign(pageContext, globalContext._globalConfigPublic);
	objectAssign(pageContext, getPageContextUrlComputed(pageContext));
	{
		let headers;
		if (pageContextInit.headersOriginal) {
			headers = normalizeHeaders(pageContextInit.headersOriginal);
			assertUsage$1(!("headers" in pageContextInit), "You're defining pageContextInit.headersOriginal as well as pageContextInit.headers but you should only define pageContextInit.headersOriginal instead, see https://vike.dev/headers");
		} else if (pageContextInit.headers) {
			headers = pageContextInit.headers;
			assertWarning(false, "Setting pageContextInit.headers is deprecated: set pageContextInit.headersOriginal instead, see https://vike.dev/headers", { onlyOnce: true });
		} else headers = null;
		objectAssign(pageContext, { headers });
	}
	updateType(pageContext, createPageContextShared(pageContext, globalContext._globalConfigPublic));
	return pageContext;
}
function createPageContextServerWithoutGlobalContext(pageContextInit, requestId) {
	return createPageContextBase(pageContextInit, false, requestId);
}
function createPageContextBase(pageContextInit, isPrerendering, requestId) {
	const pageContext = createPageContextObject();
	objectAssign(pageContext, pageContextInit);
	objectAssign(pageContext, {
		isClientSide: false,
		isPrerendering,
		_requestId: requestId,
		abortSignal: pageContextInit?.abortSignal ?? new AbortController().signal
	});
	return pageContext;
}
const state = /* @__PURE__ */ getGlobalObject("utils/assertRouterType.ts", {});
function assertClientRouting() {
	assertNoContradiction(checkIfClientRouting());
	state.isClientRouting = true;
}
function checkIfClientRouting() {
	return state.isClientRouting !== false;
}
function assertNoContradiction(noContradiction) {
	assertUsage$1(isBrowser(), `${pc.cyan("import { something } from 'vike/client/router'")} is forbidden on the server-side`, { showStackTrace: true });
	assertWarning(noContradiction, "You shouldn't `import { something } from 'vike/client/router'` when using Server Routing. The 'vike/client/router' utilities work only with Client Routing. In particular, don't `import { navigate }` nor `import { prefetch }` as they unnecessarily bloat your client-side bundle sizes.", {
		showStackTrace: true,
		onlyOnce: true
	});
}
function escapeRegex(str) {
	return str.replace(/[/\-\\^$*+?.()|[\]{}]/g, "\\$&");
}
const PARAM_TOKEN_NEW = "@";
const PARAM_TOKEN_OLD = ":";
function assertRouteString(routeString, errPrefix = "Invalid") {
	let errPrefix2 = `${errPrefix} Route String ${highlight(routeString)}`;
	assertUsage$1(routeString !== "", `${errPrefix2} (empty string): set it to ${highlight("/")} instead`);
	assertUsage$1(["/", "*"].includes(routeString[0]), `${errPrefix2}: it should start with ${highlight("/")} or ${highlight("*")}`);
	assertUsage$1(!routeString.includes("**"), `${errPrefix2}: set it to ${highlight(routeString.split("**").join("*"))} instead`);
}
function resolveRouteString(routeString, urlPathname) {
	assertRouteString(routeString);
	const segments = parseRouteString(routeString);
	const routeRegexStrInner = segments.map((segment) => {
		if (segment.param) return "[^/]+";
		if (segment.glob) return ".*";
		return escapeRegex(segment.static);
	}).map((s) => `(${s})`).join("");
	const routeRegex = new RegExp(`^${routeRegexStrInner}/?$`);
	const routeRegexMatch = urlPathname.match(routeRegex);
	if (!routeRegexMatch) return null;
	const routeParams = {};
	const [_, ...segmentsValue] = routeRegexMatch;
	let globIdx = 0;
	const hasMultipleGlobs = segments.filter((segment) => segment.glob).length > 1;
	segments.forEach((segment, i) => {
		let val = segmentsValue[i];
		if (segment.param) routeParams[segment.param] = val;
		if (segment.glob) {
			const param = `*${hasMultipleGlobs ? ++globIdx : ""}`;
			routeParams[param] = val;
		}
	});
	return { routeParams };
}
function parseRouteString(routeString) {
	const segments = [];
	const pushStatic = (s) => {
		const segmentLast = segments[segments.length - 1];
		if (segmentLast?.static) segmentLast.static += s;
		else segments.push({ static: s });
	};
	const parts = routeString.split("/");
	parts.forEach((s, i) => {
		if (i !== 0) pushStatic("/");
		if (isParam(s)) {
			assertWarning(!s.startsWith(PARAM_TOKEN_OLD), `Outdated Route String ${highlight(routeString)}, use ${highlight(routeString.split(PARAM_TOKEN_OLD).join(PARAM_TOKEN_NEW))} instead`, { onlyOnce: true });
			segments.push({ param: s.slice(1) });
		} else if (s === "*" && i === parts.length - 1 && routeString !== "*" && routeString !== "/*") segments.push({ glob: true });
		else s.split("*").forEach((s2, i2) => {
			if (i2 !== 0) segments.push({ glob: true });
			if (s2 !== "") pushStatic(s2);
		});
	});
	return segments;
}
function analyzeRouteString(routeString) {
	const segments = parseRouteString(routeString);
	const countStaticParts = (s) => s?.split("/").filter(Boolean).length || 0;
	let numberOfStaticPartsBeginning = 0;
	for (const segment of segments) {
		if (!segment.static) break;
		numberOfStaticPartsBeginning += countStaticParts(segment.static);
	}
	const numberOfStaticParts = segments.map((s) => countStaticParts(s.static)).reduce((sum, a) => sum + a, 0);
	const numberOfParams = segments.filter((s) => s.param).length;
	const numberOfGlobs = segments.filter((s) => s.glob).length;
	return {
		numberOfStaticPartsBeginning,
		numberOfStaticParts,
		numberOfParams,
		numberOfGlobs
	};
}
function isParam(routeSegment) {
	return routeSegment.startsWith(PARAM_TOKEN_NEW) || routeSegment.startsWith(PARAM_TOKEN_OLD);
}
function isStaticRouteString(routeString) {
	const match2 = resolveRouteString(routeString, routeString);
	assert$1(match2);
	return Object.keys(match2.routeParams).length === 0;
}
function highlight(routeString) {
	if (isBrowser()) return `'${routeString}'`;
	else {
		if (routeString === "") routeString = "''";
		return pc.cyan(routeString);
	}
}
function resolvePrecedence(routeMatches) {
	routeMatches.sort(sortMatches).sort(makeFirst((routeMatch) => routeMatch.routeType === "FUNCTION" && !!routeMatch.precedence && routeMatch.precedence < 0)).sort(makeFirst((routeMatch) => routeMatch.routeType === "STRING" && isStaticRouteString(routeMatch.routeString) === false)).sort(makeFirst((routeMatch) => routeMatch.routeType === "FUNCTION" && !routeMatch.precedence)).sort(makeFirst((routeMatch) => routeMatch.routeType === "STRING" && isStaticRouteString(routeMatch.routeString) === true)).sort(makeFirst((routeMatch) => routeMatch.routeType === "FILESYSTEM")).sort(makeFirst((routeMatch) => routeMatch.routeType === "FUNCTION" && !!routeMatch.precedence && routeMatch.precedence > 0));
}
function sortMatches(routeMatch1, routeMatch2) {
	{
		const precedence1 = routeMatch1.precedence ?? 0;
		const precedence2 = routeMatch2.precedence ?? 0;
		if (precedence1 !== precedence2) return precedence1 > precedence2 ? -1 : 1;
	}
	if (!routeMatch2.routeString) return 0;
	if (!routeMatch1.routeString) return 0;
	{
		const getValue = (routeString) => analyzeRouteString(routeString).numberOfStaticPartsBeginning;
		const result = higherFirst(getValue)(routeMatch1.routeString, routeMatch2.routeString);
		if (result !== 0) return result;
	}
	{
		const getValue = (routeString) => analyzeRouteString(routeString).numberOfStaticParts;
		const result = higherFirst(getValue)(routeMatch1.routeString, routeMatch2.routeString);
		if (result !== 0) return result;
	}
	{
		const getValue = (routeString) => analyzeRouteString(routeString).numberOfGlobs;
		const result = lowerFirst(getValue)(routeMatch1.routeString, routeMatch2.routeString);
		if (result !== 0) return result;
	}
	{
		const getValue = (routeString) => analyzeRouteString(routeString).numberOfParams;
		const result = higherFirst(getValue)(routeMatch1.routeString, routeMatch2.routeString);
		if (result !== 0) return result;
	}
	return 0;
}
function isObjectWithKeys(obj, keys) {
	if (!isPlainObject(obj)) return false;
	for (const key of Object.keys(obj)) if (!keys.includes(key)) return false;
	return true;
}
async function execHookOnBeforeRoute(pageContext) {
	const pageContextFromOnBeforeRouteHook = {};
	if (!pageContext._globalContext._onBeforeRouteHook) return null;
	const pageContextFromHook = await getPageContextFromHook(pageContext._globalContext._onBeforeRouteHook, pageContext);
	if (pageContextFromHook) {
		objectAssign(pageContextFromOnBeforeRouteHook, pageContextFromHook);
		if (hasProp(pageContextFromOnBeforeRouteHook, "pageId", "string") || hasProp(pageContextFromOnBeforeRouteHook, "pageId", "null")) {
			if (!hasProp(pageContextFromOnBeforeRouteHook, "routeParams")) objectAssign(pageContextFromOnBeforeRouteHook, { routeParams: {} });
			else assert$1(hasProp(pageContextFromOnBeforeRouteHook, "routeParams", "object"));
			objectAssign(pageContextFromOnBeforeRouteHook, { _routingProvidedByOnBeforeRouteHook: true });
			return pageContextFromOnBeforeRouteHook;
		}
	}
	objectAssign(pageContextFromOnBeforeRouteHook, { _routingProvidedByOnBeforeRouteHook: false });
	return pageContextFromOnBeforeRouteHook;
}
async function getPageContextFromHook(onBeforeRouteHook, pageContext) {
	let { hookReturn } = execHookSingleSync(onBeforeRouteHook, pageContext._globalContext, pageContext, getPageContextPublicShared);
	assertSyncRouting(hookReturn, `The onBeforeRoute() hook ${onBeforeRouteHook.hookFilePath}`);
	hookReturn = await hookReturn;
	const errPrefix = `The onBeforeRoute() hook defined by ${onBeforeRouteHook.hookFilePath}`;
	assertUsage$1(hookReturn === null || hookReturn === void 0 || isObjectWithKeys(hookReturn, ["pageContext"]) && hasProp(hookReturn, "pageContext"), `${errPrefix} should return ${pc.cyan("null")}, ${pc.cyan("undefined")}, or a plain JavaScript object ${pc.cyan("{ pageContext: { /* ... */ } }")}`);
	if (hookReturn === null || hookReturn === void 0) return null;
	assertUsage$1(hasProp(hookReturn, "pageContext", "object"), `${errPrefix} returned ${pc.cyan("{ pageContext }")} but pageContext should be a plain JavaScript object.`);
	if (hasProp(hookReturn.pageContext, "pageId") && !hasProp(hookReturn.pageContext, "pageId", "null")) {
		const errPrefix2 = `${errPrefix} returned ${pc.cyan("{ pageContext: { pageId } }")} but ${pc.cyan("pageId")} should be`;
		assertUsage$1(hasProp(hookReturn.pageContext, "pageId", "string"), `${errPrefix2} a string or null`);
		assertUsage$1(pageContext._globalContext._allPageIds.includes(hookReturn.pageContext.pageId), `${errPrefix2} ${joinEnglish(pageContext._globalContext._allPageIds.map((s) => pc.cyan(s)), "or")}`);
	}
	if (hasProp(hookReturn.pageContext, "routeParams")) assertRouteParams(hookReturn.pageContext, `${errPrefix} returned ${pc.cyan("{ pageContext: { routeParams } }")} but routeParams should`);
	const deprecatedReturn = (prop) => `${errPrefix} returned ${pc.cyan(`{ pageContext: { ${prop} } }`)} which is deprecated. Return ${pc.cyan("{ pageContext: { urlLogical } }")} instead.`;
	if (hasProp(hookReturn.pageContext, "url")) {
		assertWarning(false, deprecatedReturn("url"), { onlyOnce: true });
		hookReturn.pageContext.urlLogical = hookReturn.pageContext.url;
		delete hookReturn.pageContext.url;
	}
	if (hasProp(hookReturn.pageContext, "urlOriginal")) {
		assertWarning(false, deprecatedReturn("urlOriginal"), { onlyOnce: true });
		hookReturn.pageContext.urlLogical = hookReturn.pageContext.urlOriginal;
		delete hookReturn.pageContext.urlOriginal;
	}
	if (hasProp(hookReturn.pageContext, "urlLogical")) assertUsageUrlAbsolute(hookReturn.pageContext.urlLogical, `${errPrefix} returned ${pc.cyan("{ pageContext: { urlLogical } }")} and ${pc.cyan("urlLogical")}`);
	assertPageContextProvidedByUser(hookReturn.pageContext, {
		hookFilePath: onBeforeRouteHook.hookFilePath,
		hookName: "onBeforeRoute"
	});
	const pageContextAddendumHook = {};
	objectAssign(pageContextAddendumHook, hookReturn.pageContext);
	return pageContextAddendumHook;
}
if (isBrowser()) assertClientRouting();
async function route(pageContext, skipOnBeforeRouteHook) {
	const pageContextFromRoute = {};
	debug$4("vike:routing", "Pages routes:", pageContext._globalContext._pageRoutes);
	{
		const pageContextFromOnBeforeRouteHook = await execHookOnBeforeRoute(pageContext);
		if (pageContextFromOnBeforeRouteHook) {
			if (pageContextFromOnBeforeRouteHook._routingProvidedByOnBeforeRouteHook) {
				assert$1(pageContextFromOnBeforeRouteHook.pageId);
				return pageContextFromOnBeforeRouteHook;
			} else objectAssign(pageContextFromRoute, pageContextFromOnBeforeRouteHook);
		}
		objectAssign(pageContext, pageContextFromOnBeforeRouteHook);
	}
	assertUsage$1(pageContext._globalContext._allPageIds.length > 0, "No page found. You must create at least one page.");
	assert$1(pageContext._globalContext._pageFilesAll.length > 0 || pageContext._globalContext._pageConfigs.length > 0);
	const { urlPathname } = pageContext;
	assert$1(urlPathname.startsWith("/"));
	const routeMatches = [];
	await Promise.all(pageContext._globalContext._pageRoutes.map(async (pageRoute) => {
		const { pageId, routeType } = pageRoute;
		if (pageRoute.routeType === "FILESYSTEM") {
			const { routeString } = pageRoute;
			const match2 = resolveRouteString(routeString, urlPathname);
			if (match2) {
				const { routeParams } = match2;
				routeMatches.push({
					pageId,
					routeParams,
					routeString,
					routeType
				});
			}
			return;
		}
		if (pageRoute.routeType === "STRING") {
			const { routeString } = pageRoute;
			const match2 = resolveRouteString(routeString, urlPathname);
			if (match2) {
				const { routeParams } = match2;
				assert$1(routeType === "STRING");
				routeMatches.push({
					pageId,
					routeString,
					routeParams,
					routeType
				});
			}
			return;
		}
		if (pageRoute.routeType === "FUNCTION") {
			const { routeFunction, routeFunctionFilePath } = pageRoute;
			const match2 = await resolveRouteFunction(routeFunction, pageContext, routeFunctionFilePath);
			if (match2) {
				const { routeParams, precedence } = match2;
				routeMatches.push({
					pageId,
					precedence,
					routeParams,
					routeType
				});
			}
			return;
		}
		assert$1(false);
	}));
	resolvePrecedence(routeMatches);
	const winner = routeMatches[0] ?? null;
	debug$4("vike:routing", `Route matches for URL ${pc.cyan(urlPathname)} (in precedence order):`, routeMatches);
	objectAssign(pageContextFromRoute, { _routeMatch: winner });
	if (!winner) {
		objectAssign(pageContextFromRoute, {
			pageId: null,
			routeParams: {}
		});
		return pageContextFromRoute;
	}
	{
		const { routeParams } = winner;
		assert$1(isPlainObject(routeParams));
		objectAssign(pageContextFromRoute, {
			pageId: winner.pageId,
			routeParams: winner.routeParams
		});
	}
	return pageContextFromRoute;
}
const trackers = /* @__PURE__ */ new Map();
let lastCleanup;
const maxCalls = 99;
const time = 5e3;
function catchInfiniteLoop(functionName) {
	const now = (/* @__PURE__ */ new Date()).getTime();
	{
		const cleanInterval = 1e4;
		lastCleanup ?? (lastCleanup = now);
		if (now - lastCleanup > cleanInterval) {
			trackers.forEach((tracker2, key) => {
				if (isOutdated(tracker2, now)) trackers.delete(key);
			});
			lastCleanup = now;
		}
	}
	let tracker = trackers.get(functionName);
	if (!tracker || isOutdated(tracker, now)) {
		tracker = {
			count: 0,
			startTime: now
		};
		trackers.set(functionName, tracker);
	}
	tracker.count++;
	const msg = `${functionName} called ${tracker.count} times within ${humanizeTime(time)} — infinite loop?`;
	if (tracker.count > maxCalls) assertUsage$1(false, msg);
	if (!tracker.warned && tracker.count > maxCalls * .5) {
		assertWarning(false, msg, {
			onlyOnce: false,
			showStackTrace: true
		});
		tracker.warned = true;
	}
}
function isOutdated(tracker, now) {
	return now - tracker.startTime > time;
}
function wrapFalsyError(err) {
	if (err) return err;
	return /* @__PURE__ */ new Error(`The thrown value is \`${String(err)}\``);
}
const noRouteMatch = "doesn't match the route of any of your pages";
function log404(pageContext) {
	const { urlPathname } = pageContext;
	const pageRoutes = pageContext._globalContext._pageRoutes;
	assertUsage$1(pageRoutes.length > 0, "No page found.");
	if (!pageContext._globalContext._isProduction && !isFileRequest(urlPathname) && !pageContext._isPageContextJsonRequest) {
		const routesInfo = getRoutesInfo(pageRoutes);
		let msg = `URL ${pc.cyan(urlPathname)} ${noRouteMatch}`;
		const outro = "See https://vike.dev/routing for more information about routing.";
		if (!routesInfo) msg = `${msg}. ${pc.dim(outro)}`;
		else msg = `${msg}:
${routesInfo}
${outro}`;
		assertInfo(false, msg, { onlyOnce: false });
	}
}
function getRoutesInfo(pageRoutes) {
	const linesContent = [{
		routeStr: "ROUTE",
		routeTypeSrc: "TYPE",
		routeDefinedBy: "DEFINED BY"
	}, ...pageRoutes.map((pageRoute) => {
		let routeStr;
		let routeTypeSrc;
		let routeDefinedBy;
		if (pageRoute.routeType === "FILESYSTEM") {
			assert$1(pageRoute.routeFilesystemDefinedBy);
			routeDefinedBy = pageRoute.routeFilesystemDefinedBy;
		} else {
			assert$1(pageRoute.routeDefinedAtString);
			routeDefinedBy = pageRoute.routeDefinedAtString;
		}
		if (pageRoute.routeType === "STRING") {
			routeStr = pageRoute.routeString;
			routeTypeSrc = "Route String";
		} else if (pageRoute.routeType === "FUNCTION") {
			routeStr = String(pageRoute.routeFunction);
			routeTypeSrc = "Route Function";
		} else {
			routeStr = pageRoute.routeString;
			routeTypeSrc = "Filesystem Route";
		}
		assert$1(routeStr && routeTypeSrc && routeDefinedBy);
		return {
			routeStr,
			routeTypeSrc,
			routeDefinedBy
		};
	}).sort((e1, e2) => {
		if (e1.routeTypeSrc !== "Route Function" && e2.routeTypeSrc === "Route Function") return -1;
		if (e1.routeTypeSrc === "Route Function" && e2.routeTypeSrc !== "Route Function") return 1;
		return compareString(e1.routeStr, e2.routeStr);
	})];
	const terminalWidth = getTerminalWidth() || 134;
	let width2 = Math.max(...linesContent.map(({ routeTypeSrc }) => stripAnsi(routeTypeSrc).length));
	let width3 = Math.max(...linesContent.map(({ routeDefinedBy }) => stripAnsi(routeDefinedBy).length));
	const width1_max = terminalWidth - width3 - width2 - 10;
	if (width1_max < 10) return null;
	linesContent.forEach((lineContent) => {
		let { routeStr } = lineContent;
		if (lineContent.routeTypeSrc === "Route Function") {
			routeStr = truncateRouteFunction(routeStr, width1_max);
			assert$1(stripAnsi(routeStr).length <= width1_max);
		}
		lineContent.routeStr = routeStr;
	});
	let width1 = Math.max(...linesContent.map(({ routeStr }) => stripAnsi(routeStr).length));
	if (width1 > width1_max) return null;
	let lines = linesContent.map(({ routeStr, routeTypeSrc, routeDefinedBy }, i) => {
		let cell1 = padEnd(routeStr, width1 + (stripAnsi(routeStr).length - stripAnsi(routeStr).length));
		let cell2 = padEnd(routeTypeSrc, width2);
		let cell3 = padEnd(routeDefinedBy, width3);
		if (i === 0) {
			cell1 = pc.dim(cell1);
			cell2 = pc.dim(cell2);
			cell3 = pc.dim(cell3);
		}
		let line = [
			cell1,
			cell2,
			cell3
		].join(pc.dim(" │ "));
		line = pc.dim("│ ") + line + pc.dim(" │");
		return line;
	});
	width1 = width1 + 2;
	width2 = width2 + 2;
	width3 = width3 + 2;
	lines = [
		pc.dim(`┌${"─".repeat(width1)}┬${"─".repeat(width2)}┬${"─".repeat(width3)}┐`),
		lines[0],
		pc.dim(`├${"─".repeat(width1)}┼${"─".repeat(width2)}┼${"─".repeat(width3)}┤`),
		...lines.slice(1),
		pc.dim(`└${"─".repeat(width1)}┴${"─".repeat(width2)}┴${"─".repeat(width3)}┘`)
	];
	lines.forEach((line) => {
		assert$1(stripAnsi(line).length <= terminalWidth);
	});
	return lines.join("\n");
}
function truncateRouteFunction(routeStr, lenMax) {
	routeStr = stripAnsi(routeStr);
	routeStr = removeNonAscii(routeStr);
	routeStr = routeStr.split(/\s/).filter(Boolean).join(" ");
	routeStr = truncateString(routeStr, lenMax);
	return routeStr;
}
function padEnd(str, width) {
	const padWidth = Math.max(0, width - stripAnsi(str).length);
	return str + "".padEnd(padWidth, " ");
}
function removeNonAscii(str) {
	return str.replace(/[^\x00-\x7F]/g, "");
}
function isFileRequest(urlPathname) {
	assert$1(urlPathname.startsWith("/"));
	const paths = urlPathname.split("/");
	const lastPath = paths[paths.length - 1];
	assert$1(typeof lastPath === "string");
	const parts = lastPath.split(".");
	if (parts.length < 2) return false;
	const fileExtension = parts[parts.length - 1];
	assert$1(typeof fileExtension === "string");
	return /^[a-z0-9]+$/.test(fileExtension);
}
function handleErrorWithoutErrorPage(pageContext) {
	assert$1(pageContext.pageId === null);
	assert$1(pageContext.errorWhileRendering || pageContext.is404);
	warnMissingErrorPage(pageContext._globalContext._pageConfigs.length > 0, pageContext._globalContext._isProduction);
	if (!pageContext._isPageContextJsonRequest) {
		objectAssign(pageContext, { httpResponse: createHttpResponseErrorFallback(pageContext) });
		return pageContext;
	} else {
		const __getPageAssets = async () => [];
		objectAssign(pageContext, { __getPageAssets });
		objectAssign(pageContext, { httpResponse: createHttpResponseErrorFallbackJson(pageContext) });
		return pageContext;
	}
}
function warnMissingErrorPage(isV1, isProduction) {
	if (!isProduction) assertWarning(false, [
		`No ${isV1 ? "error page" : pc.cyan("_error.page.js")} found,`,
		"we recommend defining one",
		"https://vike.dev/error-page"
	].join(" "), { onlyOnce: true });
}
assertIsNotBrowser();
function resolveUrlPathname(routeString, routeParams) {
	let parts = [{
		val: routeString,
		type: "ROUTE_STRING"
	}];
	const params = Object.entries(routeParams).map(([key, val]) => {
		if (key.startsWith("*")) {
			assert$1(key === "*" || /\d+/.test(key.slice(1)));
			assertUsage$1(key === "*", "Resolving URL with multiple globs isn't implemented yet");
		} else key = `@${key}`;
		return {
			key,
			val
		};
	});
	params.sort((a, b) => b.key.length - a.key.length);
	params.forEach(({ key, val }) => {
		parts = parts.map((part) => {
			if (part.type === "URL") return part;
			else return part.val.split(key).map((rest, i) => {
				const partURL = {
					val,
					type: "URL"
				};
				const partRouteString = {
					val: rest,
					type: "ROUTE_STRING"
				};
				return i === 0 ? [partRouteString] : [partURL, partRouteString];
			}).flat();
		}).flat();
	});
	return parts.map((p2) => p2.val).join("");
}
const redirectsErrPrefix = "[+redirects]";
function resolveRedirects(redirectsAll, urlPathname) {
	const redirects = merge(redirectsAll);
	for (const [urlSource, urlTarget] of Object.entries(redirects)) {
		const urlResolved = resolveRouteStringRedirect(urlSource, urlTarget, urlPathname);
		if (urlResolved) return urlResolved;
	}
	return null;
}
function resolveRouteStringRedirect(urlSource, urlTarget, urlPathname) {
	assertRedirect(urlSource, urlTarget);
	const match2 = resolveRouteString(urlSource, urlPathname);
	if (!match2) return null;
	const urlResolved = resolveUrlPathname(urlTarget, match2.routeParams);
	if (urlResolved === urlPathname) return null;
	assert$1(isUrlRedirectTarget(urlResolved));
	return urlResolved;
}
function assertRedirect(urlSource, urlTarget) {
	assertRouteString(urlSource, `${redirectsErrPrefix} Invalid`);
	assertUsageUrlRedirectTarget(urlTarget, `${redirectsErrPrefix} The URL redirection target`, true);
	assertParams(urlSource, urlTarget);
}
function assertParams(urlSource, urlTarget) {
	urlTarget.split("/").forEach((routeSegment) => {
		if (routeSegment.startsWith("@") || routeSegment.startsWith("*")) assertUsage$1(urlSource.split("/").includes(routeSegment), `${redirectsErrPrefix} The redirection source URL ${pc.string(urlSource)} is missing the URL parameter ${pc.string(routeSegment)} used by the redirection target URL ${pc.string(urlTarget)}`);
	});
}
function merge(objs) {
	const obj = {};
	objs.forEach((e) => {
		Object.assign(obj, e);
	});
	return obj;
}
function forkPageContext(pageContext) {
	const pageContextNew = {};
	objectAssign(pageContextNew, pageContext, true);
	return pageContextNew;
}
const globalObject = /* @__PURE__ */ getGlobalObject("runtime/renderPageServer.ts", { httpRequestsCount: 0 });
async function renderPageServer(pageContextInit, isCalledDirectlyByUser) {
	assert$1(hasProp(pageContextInit, "urlOriginal", "string"));
	assertIsUrl(pageContextInit.urlOriginal);
	onSetupRuntime();
	const requestId = getRequestId();
	const pageContextSkipRequest = getPageContextSkipRequest(pageContextInit, requestId);
	if (pageContextSkipRequest) return pageContextSkipRequest;
	const urlOriginalPretty = getUrlPretty(pageContextInit.urlOriginal);
	logHttpRequest(urlOriginalPretty, pageContextInit, requestId);
	const asyncLocalStorage = await getAsyncLocalStorage();
	const asyncStore = !asyncLocalStorage ? null : { requestId };
	const render = async () => await renderPageServerEntryOnce(pageContextInit, isCalledDirectlyByUser, requestId, asyncStore);
	const pageContextFinish = !asyncLocalStorage ? await render() : await asyncLocalStorage.run(asyncStore, render);
	logHttpResponse(urlOriginalPretty, pageContextFinish);
	assertPageContextFinish(pageContextFinish);
	return getPageContextReturn(pageContextFinish);
}
function getPageContextReturn(pageContextFinish) {
	if (!hasProp(pageContextFinish, "_globalContext", "object")) return pageContextFinish;
	return getPageContextPublicServer(pageContextFinish);
}
async function renderPageServerEntryOnce(pageContextInit, isCalledDirectlyByUser, requestId, asyncStore) {
	{
		const vikeConfigError = getVikeConfigError();
		if (vikeConfigError) return getPageContextInvalidVikeConfig(vikeConfigError.err, pageContextInit, requestId);
	}
	try {
		await initGlobalContext_renderPage();
	} catch (err) {
		assert$1(!isAbortError(err));
		const pageContext = createPageContextServerWithoutGlobalContext(pageContextInit, requestId);
		logRuntimeError(err, pageContext);
		return getPageContextHttpErrorFallback_noGlobalContext(err, pageContextInit, requestId);
	}
	{
		const vikeConfigError = getVikeConfigError();
		if (vikeConfigError) return getPageContextInvalidVikeConfig(vikeConfigError.err, pageContextInit, requestId);
	}
	const { globalContext } = await getGlobalContextServerInternal();
	assertUsage$1(true, `renderPage() doesn't run +middleware — see ${pc.underline("https://vike.dev/error/setup-middlewares")}`);
	const pageContextBegin = getPageContextBegin(pageContextInit, globalContext, requestId, asyncStore);
	{
		const pageContextHttpResponse = await checkBaseUrl(pageContextBegin, globalContext);
		if (pageContextHttpResponse) return pageContextHttpResponse;
	}
	{
		const pageContextHttpResponse = await normalizeUrl(pageContextBegin, globalContext);
		if (pageContextHttpResponse) return pageContextHttpResponse;
	}
	{
		const pageContextHttpResponse = await getPermanentRedirect(pageContextBegin, globalContext);
		if (pageContextHttpResponse) return pageContextHttpResponse;
	}
	{
		const pageContextErrorPage = await getPageContextJsonOfErrorPage(pageContextInit, pageContextBegin, globalContext);
		if (pageContextErrorPage) return pageContextErrorPage;
	}
	return await renderPageServerEntryRecursive(pageContextBegin, globalContext, requestId);
}
async function renderPageServerEntryRecursive(pageContextBegin, globalContext, requestId) {
	assert$1(requestId);
	catchInfiniteLoop(`[${getRequestTag(requestId)}] renderPageServerEntryRecursive()`);
	const pageContextNominalPageBegin = fork(pageContextBegin);
	objectAssign(pageContextNominalPageBegin, getPageContextAddendumAbort(pageContextBegin.pageContextsAborted));
	objectAssign(pageContextNominalPageBegin, { errorWhileRendering: null });
	const onError = async (err) => {
		err = wrapFalsyError(err);
		assert$1(err);
		assert$1(pageContextNominalPageSuccess === void 0);
		logRuntimeError(err, pageContextNominalPageBegin);
		return await renderPageServerEntryRecursive_onError(err, pageContextBegin, pageContextNominalPageBegin, globalContext, requestId);
	};
	let pageContextFromRoute;
	try {
		pageContextFromRoute = await route(pageContextNominalPageBegin);
	} catch (err) {
		return await onError(err);
	}
	objectAssign(pageContextNominalPageBegin, pageContextFromRoute);
	if (pageContextNominalPageBegin.pageId !== null) {
		assert$1(pageContextNominalPageBegin.pageId);
		objectAssign(pageContextNominalPageBegin, {
			is404: null,
			isErrorPage: false
		});
	} else {
		objectAssign(pageContextNominalPageBegin, {
			is404: true,
			isErrorPage: true
		});
		log404(pageContextNominalPageBegin);
		const errorPageId = getErrorPageId(pageContextNominalPageBegin._globalContext._pageFilesAll, pageContextNominalPageBegin._globalContext._pageConfigs);
		if (!errorPageId) {
			assert$1(hasProp(pageContextNominalPageBegin, "pageId", "null"));
			return handleErrorWithoutErrorPage(pageContextNominalPageBegin);
		}
		objectAssign(pageContextNominalPageBegin, { pageId: errorPageId });
	}
	assert$1(hasProp(pageContextNominalPageBegin, "pageId", "string"));
	assert$1(pageContextNominalPageBegin.errorWhileRendering === null);
	var pageContextNominalPageSuccess;
	try {
		pageContextNominalPageSuccess = await renderPageServerAfterRoute(pageContextNominalPageBegin);
	} catch (err) {
		return await onError(err);
	}
	assert$1(pageContextNominalPageBegin === pageContextNominalPageSuccess);
	return pageContextNominalPageSuccess;
}
async function renderPageServerEntryRecursive_onError(err, pageContextBegin, pageContextNominalPageBegin, globalContext, requestId) {
	assert$1(pageContextNominalPageBegin);
	assert$1(hasProp(pageContextNominalPageBegin, "urlOriginal", "string"));
	assert$1(err);
	const pageContextErrorPageInit = fork(pageContextBegin);
	objectAssign(pageContextErrorPageInit, {
		is404: false,
		isErrorPage: true,
		errorWhileRendering: err,
		routeParams: {}
	});
	if (isAbortError(err)) {
		const handled = await handleAbort(err, pageContextBegin, pageContextNominalPageBegin, requestId, pageContextErrorPageInit, globalContext);
		if (handled.pageContextReturn) return handled.pageContextReturn;
		else objectAssign(pageContextErrorPageInit, handled.pageContextAbort);
	}
	{
		const errorPageId = getErrorPageId(globalContext._pageFilesAll, globalContext._pageConfigs);
		if (!errorPageId) {
			objectAssign(pageContextErrorPageInit, { pageId: null });
			return handleErrorWithoutErrorPage(pageContextErrorPageInit);
		}
		objectAssign(pageContextErrorPageInit, { pageId: errorPageId });
	}
	let pageContextErrorPage;
	try {
		pageContextErrorPage = await renderPageServerAfterRoute(pageContextErrorPageInit);
	} catch (errErrorPage) {
		if (isAbortError(errErrorPage)) logWrongUsageAbortedErrorPage(errErrorPage, pageContextErrorPageInit);
		else if (!isSameErrorMessage(errErrorPage, err)) logRuntimeError(errErrorPage, pageContextErrorPageInit);
		return getPageContextHttpErrorFallback(err, pageContextBegin);
	}
	return pageContextErrorPage;
}
function logWrongUsageAbortedErrorPage(errErrorPage, pageContext) {
	logAbort(errErrorPage, false, pageContext);
	const pageContextAbort = errErrorPage._pageContextAbort;
	const abortCall = pageContextAbort._abortCall;
	const abortCaller = pageContextAbort._abortCaller;
	const errMsg = `Failed to render error page because ${pc.cyan(`throw ${abortCall}`)} was called: make sure ${pc.cyan(abortCaller)} isn't called for the error page, e.g. using ${pc.cyan("pageContext.isErrorPage")}`;
	try {
		assertUsage$1(false, errMsg);
	} catch (errUsage) {
		logRuntimeError(errUsage, pageContext);
	}
}
async function getPageContextJsonOfErrorPage(pageContextInit, pageContextBegin, globalContext) {
	const errorPageInfo = typeof pageContextBegin._isPageContextJsonRequest === "object" && pageContextBegin._isPageContextJsonRequest?.errorPageInfo;
	if (!errorPageInfo) return null;
	const errorPageId = getErrorPageId(globalContext._pageFilesAll, globalContext._pageConfigs);
	if (!errorPageId) return getPageContextHttpResponse404(pageContextInit, pageContextBegin._requestId, "No error page found");
	const pageContextErrorPage = fork(pageContextBegin);
	objectAssign(pageContextErrorPage, {
		pageId: errorPageId,
		routeParams: {},
		is404: errorPageInfo.abortStatusCode === 404,
		isErrorPage: true,
		errorWhileRendering: null
	});
	objectAssign(pageContextErrorPage, errorPageInfo);
	try {
		return await renderPageServerAfterRoute(pageContextErrorPage);
	} catch (err) {
		if (isAbortError(err)) logWrongUsageAbortedErrorPage(err, pageContextErrorPage);
		else logRuntimeError(err, pageContextErrorPage);
		return getPageContextHttpErrorFallback(err, pageContextBegin);
	}
}
function logHttpRequest(urlOriginal, pageContextInit, requestId) {
	createPageContextServerWithoutGlobalContext(pageContextInit, requestId);
}
pc.dim("→");
const arrowLeft = pc.dim("←");
function logHttpResponse(urlOriginalPretty, pageContextReturn) {
	const statusCode = pageContextReturn.httpResponse?.statusCode ?? null;
	{
		const { errorWhileRendering } = pageContextReturn;
		if (statusCode === null && !errorWhileRendering) {
			assert$1(errorWhileRendering === null || errorWhileRendering === void 0);
			`${arrowLeft}${prettyUrl(urlOriginalPretty)}${pc.dim("null")}`;
		} else {
			const isSuccess = statusCode !== null && statusCode >= 200 && statusCode <= 399;
			const color = (s) => pc.bold(isSuccess ? pc.green(String(s)) : pc.red(String(s)));
			const isRedirect = statusCode && 300 <= statusCode && statusCode <= 399;
			const type = isRedirect ? "redirect" : `response ${arrowLeft}`;
			if (isRedirect) {
				assert$1(pageContextReturn.httpResponse);
				const headerRedirect = pageContextReturn.httpResponse.headers.slice().reverse().find((header) => header[0].toLowerCase() === "location");
				assert$1(headerRedirect);
				urlOriginalPretty = headerRedirect[1];
			}
			`${type}${prettyUrl(urlOriginalPretty)}${color(statusCode ?? "ERR")}`;
		}
	}
}
function prettyUrl(url2) {
	try {
		url2 = decodeURI(url2);
	} catch {}
	return pc.bold(url2);
}
function getPageContextHttpErrorFallback(err, pageContextBegin) {
	const pageContextHttpErrorFallback = fork(pageContextBegin);
	objectAssign(pageContextHttpErrorFallback, {
		httpResponse: !pageContextBegin._isPageContextJsonRequest ? createHttpResponseErrorFallback(pageContextBegin) : createHttpResponseErrorFallbackJson(pageContextBegin),
		errorWhileRendering: err
	});
	return pageContextHttpErrorFallback;
}
function getPageContextHttpErrorFallback_noGlobalContext(err, pageContextInit, requestId) {
	const pageContextHttpErrorFallback = createPageContextServerWithoutGlobalContext(pageContextInit, requestId);
	objectAssign(pageContextHttpErrorFallback, {
		httpResponse: createHttpResponseErrorFallback_noGlobalContext(),
		errorWhileRendering: err
	});
	return pageContextHttpErrorFallback;
}
function getPageContextBegin(pageContextInit, globalContext, requestId, asyncStore) {
	const { _urlHandler, _isPageContextJsonRequest } = handlePageContextUrl(pageContextInit.urlOriginal);
	const pageContextBegin = createPageContextServer(pageContextInit, globalContext, {
		isPrerendering: false,
		urlHandler: _urlHandler,
		isPageContextJsonRequest: _isPageContextJsonRequest,
		requestId
	});
	objectAssign(pageContextBegin, {
		_requestId: requestId,
		_asyncStore: asyncStore,
		pageContextsAborted: []
	});
	return pageContextBegin;
}
function handlePageContextUrl(urlOriginal) {
	const { isPageContextJsonRequest } = handlePageContextRequestUrl(urlOriginal);
	return {
		_isPageContextJsonRequest: isPageContextJsonRequest,
		_urlHandler: (url2) => handlePageContextRequestUrl(url2).urlWithoutPageContextRequestSuffix
	};
}
function getRequestId() {
	const requestId = ++globalObject.httpRequestsCount;
	assert$1(requestId >= 1);
	return requestId;
}
function assertIsUrl(urlOriginal) {
	assertUsage$1(isUrl(urlOriginal), `${pc.code("renderPage(pageContextInit)")} (https://vike.dev/renderPage) called with ${pc.code(`pageContextInit.urlOriginal===${JSON.stringify(urlOriginal)}`)} which isn't a valid URL.`);
}
function assertIsNotViteRequest(urlPathname, urlOriginal) {
	if (!(urlPathname.startsWith("/@vite/client") || urlPathname.startsWith("/@fs/") || urlPathname.startsWith("/__vite_ping"))) return;
	assertUsage$1(false, `${pc.code("renderPage(pageContextInit)")} called with ${pc.code(`pageContextInit.urlOriginal===${JSON.stringify(urlOriginal)}`)} which is unexpected because the URL ${pc.bold(urlOriginal)} should have already been handled by the development middleware: make sure the ${pc.cyan("createDevMiddleware()")} middleware is executed *before* the ${pc.cyan("renderPage()")} middleware, see ${pc.underline("https://vike.dev/renderPage")}`);
}
async function normalizeUrl(pageContextBegin, globalContext) {
	const pageContext = fork(pageContextBegin);
	const { trailingSlash, disableUrlNormalization } = globalContext.config;
	if (disableUrlNormalization) return null;
	const { urlOriginal } = pageContext;
	const { isPageContextJsonRequest } = handlePageContextRequestUrl(urlOriginal);
	if (isPageContextJsonRequest) return null;
	const urlNormalized = normalizeUrlPathname(urlOriginal, trailingSlash ?? false, globalContext.baseServer);
	if (!urlNormalized) return null;
	objectAssign(pageContext, { httpResponse: createHttpResponseRedirect({
		url: urlNormalized,
		statusCode: 301
	}, pageContext) });
	return pageContext;
}
async function getPermanentRedirect(pageContextBegin, globalContext) {
	const pageContext = fork(pageContextBegin);
	const urlWithoutBase = removeBaseServer(pageContext.urlOriginal, globalContext.baseServer);
	let origin = null;
	let urlTargetExternal = null;
	let urlTarget = modifyUrlPath(urlWithoutBase, (urlPathname) => {
		const urlTarget2 = resolveRedirects(globalContext.config.redirects ?? [], urlPathname);
		if (urlTarget2 === null) return null;
		if (!isUrl(urlTarget2)) {
			assert$1(isUri(urlTarget2));
			urlTargetExternal = urlTarget2;
			return null;
		}
		const { urlModified, origin: origin_ } = removeUrlOrigin(urlTarget2);
		origin = origin_;
		return urlModified;
	});
	if (urlTargetExternal) urlTarget = urlTargetExternal;
	else {
		let originChanged = false;
		if (origin) {
			const urlModified = setUrlOrigin(urlTarget, origin);
			if (urlModified !== false) {
				originChanged = true;
				urlTarget = urlModified;
			}
		}
		if (normalize(urlTarget) === normalize(urlWithoutBase)) return null;
		if (!originChanged) urlTarget = modifyUrlPath(urlTarget, (urlPathname) => prependBase(urlPathname, globalContext.baseServer));
		assert$1(urlTarget !== pageContext.urlOriginal);
	}
	objectAssign(pageContext, { httpResponse: createHttpResponseRedirect({
		url: urlTarget,
		statusCode: 301
	}, pageContext) });
	return pageContext;
}
function normalize(url2) {
	return url2 || "/";
}
async function handleAbort(errAbort, pageContextBegin, pageContextNominalPageBegin, requestId, pageContextErrorPageInit, globalContext) {
	if (pageContextNominalPageBegin.pageId === getErrorPageId(globalContext._pageFilesAll, globalContext._pageConfigs)) {
		logWrongUsageAbortedErrorPage(errAbort, pageContextNominalPageBegin);
		return { pageContextReturn: getPageContextHttpErrorFallback(errAbort, pageContextBegin) };
	}
	logAbort(errAbort, globalContext._isProduction, pageContextNominalPageBegin);
	const pageContextAbort = errAbort._pageContextAbort;
	assert$1(pageContextAbort);
	assert$1(!pageContextAbort._navAbort);
	addNewPageContextAborted(pageContextBegin.pageContextsAborted, pageContextNominalPageBegin, pageContextAbort, getPageContextPublicServer);
	const forkPageContextBegin = () => {
		const pageContext = fork(pageContextBegin);
		const pageContextAddendumAbort = getPageContextAddendumAbort(pageContextBegin.pageContextsAborted);
		objectAssign(pageContext, pageContextAddendumAbort);
		assert$1(pageContextAddendumAbort === pageContextAbort);
		return pageContext;
	};
	if (pageContextBegin._isPageContextJsonRequest) {
		if (pageContextAbort.abortStatusCode && errorPageHasServerOnlyHook(globalContext)) return { pageContextAbort };
		const pageContext = forkPageContextBegin();
		let pageContextJson;
		if (pageContextAbort.abortStatusCode) {
			const errorPageId = getErrorPageId(globalContext._pageFilesAll, globalContext._pageConfigs);
			const abortCall = pageContextAbort._abortCall;
			assert$1(abortCall);
			assertUsage$1(errorPageId, `You called ${pc.cyan(abortCall)} but you didn't define an error page, make sure to define one https://vike.dev/error-page`);
			objectAssign(pageContext, { pageId: errorPageId });
			objectAssign(pageContext, pageContextErrorPageInit, true);
			objectAssign(pageContext, pageContextAbort);
			try {
				updateType(pageContext, await loadPageConfigsLazyServerSide(pageContext));
			} catch (errErrorPage) {
				if (isAbortError(errErrorPage)) logWrongUsageAbortedErrorPage(errErrorPage, pageContext);
				else logRuntimeError(errErrorPage, pageContext);
				return { pageContextReturn: getPageContextHttpErrorFallback(errAbort, pageContextBegin) };
			}
			pageContextJson = getPageContextJson(pageContext);
		} else pageContextJson = getPageContextClientSerializedAbort(pageContextAbort, false);
		objectAssign(pageContext, { httpResponse: await createHttpResponsePageJson(pageContextJson, pageContext) });
		return { pageContextReturn: pageContext };
	}
	if (pageContextAbort._urlRewrite) return { pageContextReturn: await renderPageServerEntryRecursive(pageContextBegin, globalContext, requestId) };
	if (pageContextAbort._urlRedirect) {
		const pageContext = forkPageContextBegin();
		objectAssign(pageContext, { httpResponse: createHttpResponseRedirect(pageContextAbort._urlRedirect, pageContextBegin) });
		return { pageContextReturn: pageContext };
	}
	assert$1(pageContextAbort.abortStatusCode);
	return { pageContextAbort };
}
function errorPageHasServerOnlyHook(globalContext) {
	const errorPageConfig = globalContext._pageConfigs.find((pageConfig) => pageConfig.isErrorPage);
	if (!errorPageConfig) return false;
	return getConfigValueRuntime(errorPageConfig, "hasServerOnlyHook", "boolean")?.value === true;
}
async function checkBaseUrl(pageContextBegin, globalContext) {
	const pageContext = fork(pageContextBegin);
	const { baseServer: baseServer2 } = globalContext;
	const { urlOriginal } = pageContext;
	const { isBaseMissing } = parseUrl(urlOriginal, baseServer2);
	if (!isBaseMissing) return;
	objectAssign(pageContext, {
		httpResponse: createHttpResponseBaseIsMissing(urlOriginal, baseServer2),
		isBaseMissing: true
	});
	return pageContext;
}
function getPageContextSkipRequest(pageContextInit, requestId) {
	const urlPathnameWithBase = parseUrl(pageContextInit.urlOriginal, "/").pathname;
	assertIsNotViteRequest(urlPathnameWithBase, pageContextInit.urlOriginal);
	let errMsg404;
	if (urlPathnameWithBase.endsWith("/favicon.ico")) errMsg404 = "No favicon.ico found";
	if (urlPathnameWithBase.endsWith(".well-known/appspecific/com.chrome.devtools.json")) errMsg404 = "Not supported";
	if (!errMsg404) return;
	return getPageContextHttpResponse404(pageContextInit, requestId, errMsg404);
}
function getPageContextHttpResponse404(pageContextInit, requestId, errMsg404) {
	const pageContext = createPageContextServerWithoutGlobalContext(pageContextInit, requestId);
	objectAssign(pageContext, { httpResponse: createHttpResponse404(errMsg404) });
	return pageContext;
}
function getPageContextInvalidVikeConfig(err, pageContextInit, requestId) {
	createPageContextServerWithoutGlobalContext(pageContextInit, requestId);
	return getPageContextHttpErrorFallback_noGlobalContext(err, pageContextInit, requestId);
}
function fork(pageContext) {
	const pageContextNew = forkPageContext(pageContext);
	if (pageContext._asyncStore) pageContext._asyncStore.pageContext = pageContextNew;
	assert$1(pageContextNew._asyncStore === pageContext._asyncStore);
	return pageContextNew;
}
function assertPageContextFinish(pageContextFinish) {
	assert$1(pageContextFinish.httpResponse);
	if (pageContextFinish._isPageContextJsonRequest) assert$1(new Headers(pageContextFinish.httpResponse.headers).get("Content-Type")?.toLowerCase() === "application/json");
}
function getRequestTag(requestId) {
	return `request-${requestId}`;
}
const routeCatchAll = {
	name: "vike",
	method: [
		"GET",
		"POST",
		"PUT",
		"PATCH",
		"HEAD",
		"OPTIONS"
	],
	path: "/**"
};
const renderPageServer_universalMiddleware = enhance(renderPageServer_universal, routeCatchAll);
function getMiddlewares_globalContext(globalContext, baseServer2) {
	return [...getMiddlewares_config(globalContext).map((plusMiddleware) => wrapWithVikeNormalizedURL(plusMiddleware, baseServer2)), renderPageServer_universalMiddleware].map(withIsHandler);
}
async function getMiddlewares_withErrorHandling() {
	if (getVikeConfigError()) return middlewares_errorHandling;
	try {
		await initGlobalContext_renderPage();
	} catch {
		return middlewares_errorHandling;
	}
	if (getVikeConfigError()) return middlewares_errorHandling;
	const { globalContext } = await getGlobalContextServerInternal();
	return globalContext.middlewares;
}
const middlewares_errorHandling = [enhance(renderPageServer_universal, { name: "vike:error-handling" })].map(withIsHandler);
async function renderPageServer_universal(request, context, runtime) {
	const pageContextInit = {
		urlOriginal: request.url,
		headersOriginal: request.headers,
		abortSignal: request.signal,
		req: "req" in runtime ? runtime.req : null,
		res: "res" in runtime ? runtime.res : null,
		runtime,
		...context
	};
	addUserAgent_deprecated(pageContextInit, request, runtime);
	const { httpResponse } = await renderPageServer(pageContextInit, false);
	return new Response(httpResponse.getReadableWebStream(), {
		status: httpResponse.statusCode,
		headers: httpResponse.headers
	});
}
function getMiddlewares_config(globalContext) {
	return (globalContext.config.middleware ?? []).flat();
}
function wrapWithVikeNormalizedURL(plusMiddleware, baseServer2) {
	const { path, method, ...options } = getOptions(plusMiddleware);
	if (path) assertPath(options.name, path, baseServer2);
	if (isHandler(plusMiddleware)) return enhance(plusMiddleware, path ? { path: prependBase(path.startsWith("/") ? path : `/${path}`, baseServer2) } : {});
	const isMatch2 = path && createMatcher(path, method);
	const plusMiddlewareMerged = mergeContext(plusMiddleware);
	return enhance(async (request, context, runtime) => {
		const { isPageContextJsonRequest, urlWithoutPageContextRequestSuffix } = handlePageContextRequestUrl(request.url);
		if (isMatch2) {
			const { href, isBaseMissing } = parseUrl(urlWithoutPageContextRequestSuffix, baseServer2);
			if (isBaseMissing || !isMatch2(new Request(href, { method: request.method }))) return;
		}
		const answer = await getUniversal(plusMiddlewareMerged)(request, context, runtime);
		return isPageContextJsonRequest ? toPageContextJsonAnswer(answer) : answer;
	}, {
		...options,
		runs: "until-response"
	});
}
function toPageContextJsonAnswer(answer) {
	const toReload = (response) => {
		const headers = new Headers(response.headers);
		headers.delete("content-type");
		return new Response(response.body, {
			status: 404,
			headers
		});
	};
	if (answer instanceof Response) return toReload(answer);
	if (typeof answer !== "function") return answer;
	return async (response) => {
		const replaced = await answer(response);
		const isVikeJson = replaced?.status === response.status && replaced.headers.get("content-type")?.includes("application/json");
		return replaced && (isVikeJson ? replaced : toReload(replaced));
	};
}
function assertPath(name, path, baseServer2) {
	const base = baseServer2.replace(/\/$/, "");
	if (!base || path !== base && !path.startsWith(`${base}/`)) return;
	assertWarning(false, `The +middleware ${name ? `${pc.bold(name)} ` : ""}has the path ${pc.cyan(path)}, which starts with the Base URL ${pc.cyan(baseServer2)}. A +middleware path is relative to the Base URL, use ${pc.cyan(path.slice(base.length) || "/")} instead.`, { onlyOnce: `middleware-path:${name}:${path}` });
}
function mergeContext(middleware) {
	return enhance(async (request, context, runtime) => {
		const result = await getUniversal(middleware)(request, context, runtime);
		if (!result || result instanceof Response || typeof result === "function") return result;
		return {
			...context,
			...result
		};
	}, getOptions(middleware));
}
function getOptions(middleware) {
	const options = {
		name: getUniversalProp(middleware, nameSymbol),
		path: getUniversalProp(middleware, pathSymbol),
		method: getUniversalProp(middleware, methodSymbol),
		order: getUniversalProp(middleware, orderSymbol),
		runs: getUniversalProp(middleware, runsSymbol)
	};
	return Object.fromEntries(Object.entries(options).filter(([, value]) => value !== void 0));
}
function withIsHandler(middleware) {
	return Object.assign(middleware, { isHandler: isHandler(middleware) });
}
function addUserAgent_deprecated(pageContextInit, request, runtime) {
	if (runtime.adapter === "other" && "req" in runtime) Object.defineProperty(pageContextInit, "userAgent", {
		get() {
			assertWarning(false, `${pc.cyan("pageContext.userAgent")} is deprecated: use ${pc.cyan("pageContext.headers['user-agent']")} instead.`, {
				showStackTrace: true,
				onlyOnce: true
			});
			return request.headers.get("user-agent") ?? void 0;
		},
		enumerable: false
	});
}
function getMiddlewaresPipe_handlers(middlewaresUserLand) {
	const handlersUserLand = middlewaresUserLand.filter(isHandler);
	const router = pipe((middlewares) => pipeRoute([...handlersUserLand, ...middlewares.filter((middleware) => middleware.isHandler)]));
	return enhance(async (request, context, runtime) => {
		return await router(request, context, runtime) ?? new Response("Not Found", { status: 404 });
	}, {
		name: "vike:handlers",
		method: [
			"GET",
			"HEAD",
			"POST",
			"PUT",
			"DELETE",
			"CONNECT",
			"OPTIONS",
			"TRACE",
			"PATCH"
		],
		path: "/**"
	});
}
function getMiddlewaresPipe_nonHandlers(middlewaresUserLand) {
	const nonHandlersUserLand = middlewaresUserLand.filter((middleware) => !isHandler(middleware));
	return enhance(pipe((middlewares) => pipeNonHandlers$1(middlewares, nonHandlersUserLand)), { name: "vike:nonHandlers" });
}
function pipeNonHandlers$1(middlewares, nonHandlersUserLand) {
	return pipeRoute([...middlewares.filter((middleware) => !middleware.isHandler), ...nonHandlersUserLand.map((middleware) => mergeContext(enhance(middleware, { runs: "always" })))]);
}
function pipe(getPipe) {
	const cache = /* @__PURE__ */ new WeakMap();
	return async (request, context, runtime) => {
		const middlewares = await getMiddlewares_withErrorHandling();
		let ret = cache.get(middlewares);
		if (!ret) cache.set(middlewares, ret = getPipe(middlewares));
		return ret(request, context, runtime);
	};
}
const vikeUniversalMiddleware = enhance(handler, routeCatchAll);
const pipeNonHandlers = getMiddlewaresPipe_nonHandlers([]);
const pipeHandlers = getMiddlewaresPipe_handlers([]);
async function handler(request, context = {}, runtime = getAdapterRuntime("other", { params: void 0 })) {
	context = { ...context };
	const answer = await pipeNonHandlers(request, context, runtime);
	if (answer instanceof Response) return answer;
	if (answer && typeof answer === "object") context = answer;
	const response = await pipeHandlers(request, context, runtime);
	return typeof answer === "function" ? await answer(response) ?? response : response;
}
const mod = { fetch: vikeUniversalMiddleware };
function getOriginalRequest(request) {
	const xOriginalPath = request.headers.get("x-original-path");
	let newUrl = null;
	let newRequest = request;
	if (typeof xOriginalPath === "string") {
		const requestUrl = new URL(request.url);
		const originalUrl = new URL(xOriginalPath, requestUrl);
		if (!originalUrl.search) originalUrl.search = requestUrl.search;
		newUrl = originalUrl.toString();
	}
	if (newUrl && request.url !== newUrl) {
		const requestInit = {
			method: request.method,
			headers: request.headers,
			body: request.body,
			mode: request.mode,
			credentials: request.credentials,
			cache: request.cache,
			redirect: request.redirect,
			referrer: request.referrer,
			integrity: request.integrity
		};
		if (request.body) requestInit.duplex = "half";
		newRequest = new Request(newUrl, requestInit);
	}
	return newRequest;
}
if (mod?.fetch) {
	const ori = mod.fetch;
	mod.fetch = (r) => {
		return ori(getOriginalRequest(r));
	};
}
const def = mod?.server?.nodeHandler ?? mod;
export { def as default };
