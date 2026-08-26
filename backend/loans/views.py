from datetime import timedelta

from django.utils import timezone
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response

from .models import Loan
from .serializers import LoanSerializer


class LoanViewSet(viewsets.ModelViewSet):
    queryset = Loan.objects.all()
    serializer_class = LoanSerializer

    def perform_create(self, serializer):
        book = serializer.validated_data['book']

        borrowed_count = Loan.objects.filter(
            book=book,
            status='borrowed'
        ).count()

        available = book.quantity - borrowed_count

        if available <= 0:
            raise ValidationError({
                'book': 'This book is not available.'
            })

        due_date = timezone.now() + timedelta(days=14)

        serializer.save(
            due_date=due_date
        )

    @action(detail=True, methods=['post'])
    def return_book(self, request, pk=None):
        loan = self.get_object()

        if loan.status == 'returned':
            return Response(
                {
                    'detail':
                    'This book has already been returned.'
                },
                status=status.HTTP_400_BAD_REQUEST
            )

        loan.status = 'returned'
        loan.return_date = timezone.now()
        loan.save()

        return Response(
            LoanSerializer(loan).data,
            status=status.HTTP_200_OK
        )