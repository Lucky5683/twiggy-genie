from pydantic import BaseModel, Field


class AgentMessage(BaseModel):
    role: str = Field(pattern="^(user|assistant)$")
    content: str


class AgentChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=2000)
    history: list[AgentMessage] = Field(default_factory=list)
    city: str | None = None
    delivery_address: str | None = None
    diet: str | None = Field(default=None, pattern="^(veg|jain|egg|nonveg)$")
    allergens: list[str] | None = None
    confirm_order: bool = False
    high_value_confirmed: bool = False


class ToolExecutionEvent(BaseModel):
    tool: str
    status: str
    summary: str
    args: dict | None = None


class AgentChatResponse(BaseModel):
    reply: str
    tools_executed: list[ToolExecutionEvent] = Field(default_factory=list)
    needs_clarification: bool = False
    awaiting_confirmation: bool = False
    checkout_preview: dict | None = None
    placed_order: dict | None = None
    extracted_constraints: dict | None = None
