import http from "http";

    type LogMessage = {
      SenderTag: string;
      LogTag: string;
      LogID: number;
      data: Record<string, unknown>;
    };

    function sendLog(log: LogMessage): Promise<string> {
      const body = JSON.stringify(log);

      return new Promise((resolve, reject) => {
        const request = http.request(
          {
            hostname: "127.0.0.1",
            port: 8000,
            path: "/log",
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "Content-Length": Buffer.byteLength(body),
            },
          },
          (response) => {
            let responseBody = "";

            response.on("data", (chunk) => {
              responseBody += chunk;
            });

            response.on("end", () => {
              resolve(responseBody);
            });
          }
        );

        request.on("error", reject);

        request.write(body);
        request.end();
      });
    }

    async function main(): Promise<void> {
      const response = await sendLog({
        SenderTag: "TypeScriptSender",
        LogTag: "ExampleDistinctLog",
        LogID: 1,
        data: {
          channel: "Game",
          message: "Hello from TypeScript",
        },
      });

      console.log(response);
    }

    main().catch(console.error);