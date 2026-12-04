export class ApiClient {
    constructor() {
        this.csrf = "";
        this.runId = "";
        this.queue = Promise.resolve();
    }
    async get(path) {
        return this.request(path, "GET");
    }
    post(path, body) {
        return this.request(path, "POST", body);
    }
    request(path, method, body, options = {}) {
        const headers = {
            "Content-Type": "application/json",
            "X-CSRF-Token": this.csrf,
            "X-Run-Id": options.runId ?? this.runId,
        };
        const execute = async () => {
            const controller = new AbortController(),
                timer = setTimeout(() => controller.abort(), 10000);
            try {
                const response = await fetch(path, {
                    method,
                    credentials: "same-origin",
                    headers,
                    body: body === undefined ? undefined : JSON.stringify(body),
                    signal: controller.signal,
                });
                const data = await response.json();
                if (!response.ok) {
                    const e = new Error(data.message || "请求失败，请重试");
                    e.status = response.status;
                    throw e;
                }
                return data;
            } catch (e) {
                if (e.name === "AbortError") throw new Error("连接超时，请重试");
                throw e;
            } finally {
                clearTimeout(timer);
            }
        };
        const result = this.queue.then(execute);
        this.queue = result.catch(() => {});
        return result;
    }
    releaseOnUnload() {
        if (this.runId)
            void fetch("/api/game/release", {
                method: "POST",
                keepalive: true,
                credentials: "same-origin",
                headers: { "X-CSRF-Token": this.csrf, "X-Run-Id": this.runId },
            }).catch(() => {});
    }
}
