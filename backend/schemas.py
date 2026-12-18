
from pydantic import BaseModel, ConfigDict, Field
from typing import Optional
from datetime import datetime


# =========================
# AUTHENTICATION
# =========================

class User_Create(BaseModel):
    username: str
    password: str
    usertype: str


class User_Login(BaseModel):
    username: str
    password: str


class Token(BaseModel):
    access_token: str
    token_type: str


# =========================
# CATEGORY
# =========================

class Category_Create(BaseModel):
    name: str = Field(min_length=1, max_length=100)


class Category_Update(BaseModel):
    name: Optional[str] = Field(default=None, min_length=1, max_length=100)


class Category_Response(BaseModel):
    id: int
    name: str
    owner_id: int
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)


# =========================
# MENU ITEMS
# =========================

class MenuItem_Create(BaseModel):
    name: str
    description: Optional[str] = None
    price: float = Field(gt=0)
    image_url: Optional[str] = None
    available: bool = True
    category_id: int


class MenuItem_Update(BaseModel):
    name: Optional[str] = None
    description: Optional[str] = None
    price: Optional[float] = Field(default=None, gt=0)
    image_url: Optional[str] = None
    available: Optional[bool] = None
    category_id: Optional[int] = None


class MenuItem_Response(BaseModel):
    id: int
    name: str
    description: Optional[str] = None
    price: float
    image_url: Optional[str] = None
    available: bool
    category_id: int
    owner_id: int
    created_at: Optional[datetime] = None

    model_config = ConfigDict(from_attributes=True)

class Availability_Update(BaseModel):
    available: bool