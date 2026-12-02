import { describe, expect, it } from "bun:test"
import { agent, connect, own } from "./agent.js"

describe("magpie-agent-reeve", () => {
  it("exports valid Magpie agent metadata", () => {
    expect(agent.id).toBe("reeve")
    expect(agent.name).toBe("Reeve")
    expect(agent.config).toBe("~/.config/reeve/models.json")
    expect(agent.format).toBe("json")
    expect(agent.model).toBe("defaultModel")
    expect(agent.merge).toEqual(["models"])
    expect(agent.ua).toContain("reeve")
  })

  it("extracts Reeve own models from local models.json", () => {
    const list = own({
      config: {
        models: {
          "local-1": { id: "local-1", model: "gpt-4.1-mini", vendor: "openai", source: "reeve" },
          "magpie-1": { id: "magpie-1", name: "Claude" },
        },
      },
    })
    expect(list).toEqual([{ value: "local-1", model: "gpt-4.1-mini", direct: "openai" }])
  })

  it("maps gateway credentials, models, limits, and pricing in connect()", () => {
    const result = connect({
      gateway: {
        url: "http://127.0.0.1:3425",
        v1: "http://127.0.0.1:3425/v1",
        key: "magpie-agent-reeve-secret",
      },
      models: [
        {
          id: "anthropic/claude-sonnet-4-6",
          name: "Claude Sonnet 4.6",
          context: 200000,
          output: 16384,
          pricing: {
            prompt: "0.000003",
            completion: "0.000015",
          },
        },
        {
          id: "openai/gpt-5",
          context: 4000,
          output: 8000, // 超过 contextWindow，应自动收敛
        },
        {
          id: "",
        },
      ],
    })

    expect(result["gateway.baseUrl"]).toBe("http://127.0.0.1:3425/v1")
    expect(result["gateway.apiKey"]).toBe("magpie-agent-reeve-secret")
    expect(Object.keys(result.models)).toEqual(["anthropic/claude-sonnet-4-6", "openai/gpt-5"])

    expect(result.models["anthropic/claude-sonnet-4-6"]).toEqual({
      id: "anthropic/claude-sonnet-4-6",
      name: "Claude Sonnet 4.6",
      provider: "openai-compatible",
      contextWindow: 200000,
      maxOutputTokens: 16384,
      inputPrice: 3,
      outputPrice: 15,
    })

    expect(result.models["openai/gpt-5"]).toEqual({
      id: "openai/gpt-5",
      name: "openai/gpt-5",
      provider: "openai-compatible",
      contextWindow: 4000,
      maxOutputTokens: 2000,
    })
  })
})
