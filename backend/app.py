
import os
from dotenv import load_dotenv
from typing import List

import jwt

from fastapi import (
    FastAPI,
    HTTPException,
    Depends
)

from fastapi.security import (
    HTTPBearer,
    HTTPAuthorizationCredentials
)

from fastapi.middleware.cors import CORSMiddleware

from sqlalchemy.orm import Session
from sqlalchemy import func

from db import engine, Base, get_db
from models import User, Category, MenuItem

from schemas import (
    User_Create,
    User_Login,
    Token,
    Category_Create,
    Category_Update,
    Category_Response,
     MenuItem_Create, 
     MenuItem_Update,
       MenuItem_Response,
       Availability_Update
)

from auth import (
    hash_password,
    verify_password,
    create_access_token,
    verify_token
)


# =====================================
# INITIALIZATION
# =====================================

load_dotenv()

app = FastAPI(title="SmartMenu API")

Base.metadata.create_all(bind=engine)

security = HTTPBearer()


# =====================================
# CORS
# =====================================

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "https://smart-menu-system-eight.vercel.app"
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# =====================================
# AUTHENTICATION
# =====================================

@app.post("/register")
def register(
    user: User_Create,
    db: Session = Depends(get_db)
):

    existing_user = db.query(User).filter(
        User.name == user.username
    ).first()

    if existing_user:
        raise HTTPException(
            status_code=400,
            detail="Username already registered"
        )

    hashed_pass = hash_password(user.password)

    new_user = User(
        name=user.username,
        usertype="client",
        hashed_password=hashed_pass
    )

    db.add(new_user)
    db.commit()
    db.refresh(new_user)

    return {
        "message": "User registered successfully",
        "username": new_user.name,
        "usertype": new_user.usertype
    }


@app.post("/login", response_model=Token)
def login(
    user: User_Login,
    db: Session = Depends(get_db)
):

    existing_user = db.query(User).filter(
        User.name == user.username
    ).first()

    if not existing_user or not verify_password(
        user.password,
        existing_user.hashed_password
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    access_token = create_access_token(
        data={
            "sub": str(existing_user.id),
            "usertype": existing_user.usertype
        }
    )

    return {
        "access_token": access_token,
        "token_type": "bearer"
    }


# =====================================
# CURRENT USER
# =====================================

def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security),
    db: Session = Depends(get_db)
):

    token = credentials.credentials

    try:
        payload = verify_token(token)
        user_id = int(payload["sub"])

    except (jwt.InvalidTokenError, KeyError, TypeError, ValueError):
        raise HTTPException(
            status_code=401,
            detail="Invalid or expired token"
        )

    current_user = db.query(User).filter(
        User.id == user_id
    ).first()

    if not current_user:
        raise HTTPException(
            status_code=401,
            detail="User not found"
        )

    return current_user


@app.get("/profile")
def profile(
    current_user: User = Depends(get_current_user)
):

    return {
         "id": current_user.id,
        "message": "You are logged in!",
        "username": current_user.name,
        "usertype": current_user.usertype
    }


# =====================================
# CATEGORY MANAGEMENT
# =====================================

# CREATE CATEGORY

@app.post(
    "/categories",
    response_model=Category_Response
)
def create_category(
    category: Category_Create,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    name = category.name.strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Category name cannot be empty"
        )

    existing_category = db.query(Category).filter(
        Category.owner_id == current_user.id,
        func.lower(Category.name) == name.lower()
    ).first()

    if existing_category:
        raise HTTPException(
            status_code=400,
            detail="Category already exists"
        )

    new_category = Category(
        name=name,
        owner_id=current_user.id
    )

    db.add(new_category)
    db.commit()
    db.refresh(new_category)

    return new_category


# GET ALL CATEGORIES

@app.get(
    "/categories",
    response_model=List[Category_Response]
)
def get_categories(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    categories = db.query(Category).filter(
        Category.owner_id == current_user.id
    ).order_by(Category.id.desc()).all()

    return categories


# UPDATE CATEGORY

@app.put(
    "/categories/{category_id}",
    response_model=Category_Response
)
def update_category(
    category_id: int,
    category: Category_Update,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    existing_category = db.query(Category).filter(
        Category.id == category_id,
        Category.owner_id == current_user.id
    ).first()

    if not existing_category:
        raise HTTPException(
            status_code=404,
            detail="Category not found"
        )

    if category.name is None:
        raise HTTPException(
            status_code=400,
            detail="Category name is required"
        )

    name = category.name.strip()

    if not name:
        raise HTTPException(
            status_code=400,
            detail="Category name cannot be empty"
        )

    duplicate = db.query(Category).filter(
        Category.owner_id == current_user.id,
        func.lower(Category.name) == name.lower(),
        Category.id != category_id
    ).first()

    if duplicate:
        raise HTTPException(
            status_code=400,
            detail="Category already exists"
        )

    existing_category.name = name

    db.commit()
    db.refresh(existing_category)

    return existing_category


# DELETE CATEGORY

@app.delete("/categories/{category_id}")
def delete_category(
    category_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):

    existing_category = db.query(Category).filter(
        Category.id == category_id,
        Category.owner_id == current_user.id
    ).first()

    if not existing_category:
        raise HTTPException(
            status_code=404,
            detail="Category not found"
        )

    menu_items = db.query(MenuItem).filter(
        MenuItem.category_id == category_id,
        MenuItem.owner_id == current_user.id
    ).first()

    if menu_items:
        raise HTTPException(
            status_code=400,
            detail="Cannot delete category containing menu items"
        )

    db.delete(existing_category)
    db.commit()

    return {
        "message": "Category deleted successfully"
    }

# GET ALL MENU ITEMS
@app.get("/menu-items", response_model=List[MenuItem_Response])
def get_menu_items(
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    return (
        db.query(MenuItem)
        .filter(MenuItem.owner_id == current_user.id)
        .all()
    )
# TOGGLE MENU ITEM AVAILABILITY
@app.patch("/menu-items/{item_id}/availability")
def update_menu_item_availability(
    item_id: int,
    data: Availability_Update,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing_item = db.query(MenuItem).filter(
        MenuItem.id == item_id,
        MenuItem.owner_id == current_user.id
    ).first()

    if not existing_item:
        raise HTTPException(
            status_code=404,
            detail="Menu item not found"
        )

    existing_item.available = data.available

    db.commit()
    db.refresh(existing_item)

    return {
        "message": "Availability updated successfully",
        "id": existing_item.id,
        "available": existing_item.available
    }

# CREATE MENU ITEM
@app.post("/menu-items", response_model=MenuItem_Response)
def create_menu_item(
    item: MenuItem_Create,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    category = db.query(Category).filter(
        Category.id == item.category_id,
        Category.owner_id == current_user.id
    ).first()

    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    new_item = MenuItem(
        name=item.name,
        category_id=item.category_id,
        description=item.description,
        price=item.price,
        available=item.available,
        owner_id=current_user.id
    )

    db.add(new_item)
    db.commit()
    db.refresh(new_item)

    return new_item


# UPDATE MENU ITEM
@app.put("/menu-items/{item_id}", response_model=MenuItem_Response)
def update_menu_item(
    item_id: int,
    item: MenuItem_Update,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing_item = db.query(MenuItem).filter(
        MenuItem.id == item_id,
        MenuItem.owner_id == current_user.id
    ).first()

    if not existing_item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    category = db.query(Category).filter(
        Category.id == item.category_id,
        Category.owner_id == current_user.id
    ).first()

    if not category:
        raise HTTPException(status_code=404, detail="Category not found")

    existing_item.name = item.name
    existing_item.category_id = item.category_id
    existing_item.description = item.description
    existing_item.price = item.price
    existing_item.available = item.available

    db.commit()
    db.refresh(existing_item)

    return existing_item


# DELETE MENU ITEM
@app.delete("/menu-items/{item_id}")
def delete_menu_item(
    item_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user)
):
    existing_item = db.query(MenuItem).filter(
        MenuItem.id == item_id,
        MenuItem.owner_id == current_user.id
    ).first()

    if not existing_item:
        raise HTTPException(status_code=404, detail="Menu item not found")

    db.delete(existing_item)
    db.commit()

    return {"message": "Menu item deleted successfully"}



# =====================================
# PUBLIC CUSTOMER MENU
# =====================================

@app.get("/public/menu/{owner_id}")
def get_public_menu(
    owner_id: int,
    db: Session = Depends(get_db)
):
    # Find restaurant owner
    owner = db.query(User).filter(
        User.id == owner_id
    ).first()

    if not owner:
        raise HTTPException(
            status_code=404,
            detail="Restaurant not found"
        )

    # Get restaurant categories
    categories = db.query(Category).filter(
        Category.owner_id == owner_id
    ).order_by(Category.id.asc()).all()

    # Get only available menu items belonging to this owner
    menu_items = db.query(MenuItem).filter(
        MenuItem.owner_id == owner_id,
        MenuItem.available == True
    ).all()

    result_categories = []

    for category in categories:
        category_items = [
            {
                "id": item.id,
                "name": item.name,
                "description": item.description,
                "price": item.price,
                "available": item.available
            }
            for item in menu_items
            if item.category_id == category.id
        ]

        if category_items:
            result_categories.append({
                "id": category.id,
                "name": category.name,
                "items": category_items
            })

    return {
        "restaurant_id": owner.id,
        "restaurant_name": owner.name,
        "categories": result_categories
    }
