from rest_framework import viewsets
from rest_framework.permissions import IsAuthenticated

from .models import Member
from .serializers import MemberSerializer
from accounts.permissions import IsAdmin, IsLibrarianOrAdmin


class MemberViewSet(viewsets.ModelViewSet):
    queryset = Member.objects.all()
    serializer_class = MemberSerializer

    def get_permissions(self):
        if self.action == 'destroy':
            permission_classes = [IsAdmin]
        elif self.action in ['create', 'update', 'partial_update']:
            permission_classes = [IsLibrarianOrAdmin]
        else:
            permission_classes = [IsAuthenticated]

        return [permission() for permission in permission_classes]