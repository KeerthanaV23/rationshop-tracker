from django.urls import path
from rest_framework_simplejwt.views import TokenObtainPairView, TokenRefreshView

from . import views as v

urlpatterns = [
    path("auth/register/", v.RegisterView.as_view()),
    path("me/", v.MeView.as_view()),
    path("auth/token/", TokenObtainPairView.as_view()),
    path("auth/token/refresh/", TokenRefreshView.as_view()),
    path("shops/", v.ShopListView.as_view()),
    path("shops/<int:pk>/", v.ShopDetailView.as_view()),
    path("shops/<int:pk>/stock/<str:item>/", v.StockUpdateView.as_view()),
    path("shops/<int:pk>/queue/", v.QueueLevelView.as_view()),
    path("shops/<int:pk>/queue/call-next/", v.CallNextView.as_view()),
    path("shops/<int:pk>/queue/reset/", v.ResetQueueView.as_view()),
    path("shops/<int:pk>/token/", v.TokenView.as_view()),
    path("shops/<int:pk>/alerts/", v.AlertToggleView.as_view()),
    path("me/tokens/", v.MyTokensView.as_view()),
    path("me/alerts/", v.MyAlertsView.as_view()),
    path("complaints/", v.ComplaintView.as_view()),
]
