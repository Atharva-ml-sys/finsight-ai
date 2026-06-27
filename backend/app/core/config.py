"""
FinSight AI - Configuration
Loads and validates environment variables (API keys, settings) from .env
"""

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # API Keys (loaded from .env)
    GROQ_API_KEY: str
    GEMINI_API_KEY: str

    # LLM model settings
    GROQ_MODEL: str = "openai/gpt-oss-120b"        # text reasoning (fast)
    GEMINI_MODEL: str = "gemini-2.5-flash"                  # vision / multimodal

    # Agent guardrails
    MAX_AGENT_STEPS: int = 10                       # anti runaway-agent limit

    # App settings
    APP_NAME: str = "FinSight AI"
    APP_VERSION: str = "0.1.0"

    # Tell pydantic to read from the .env file
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )


# Single shared settings instance used across the whole app
settings = Settings()