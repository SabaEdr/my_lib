from rest_framework import serializers
from .models import Loan


class LoanSerializer(serializers.ModelSerializer):

    book_title = serializers.CharField(
        source='book.title',
        read_only=True
    )

    member_name = serializers.CharField(
        source='member.name',
        read_only=True
    )

    class Meta:
        model = Loan
        fields = [
    'id',
    'book',
    'book_title',
    'member',
    'member_name',
    'borrow_date',
    'due_date',
    'return_date',
    'extension_count',
    'status',
]