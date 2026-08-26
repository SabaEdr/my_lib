from rest_framework import serializers
from .models import Book
from loans.models import Loan


class BookSerializer(serializers.ModelSerializer):
    borrowed = serializers.SerializerMethodField()
    available = serializers.SerializerMethodField()

    class Meta:
        model = Book
        fields = [
            'id',
            'title',
            'author',
            'isbn',
            'category',
            'publish_year',
            'quantity',
            'borrowed',
            'available',
        ]

    def get_borrowed(self, obj):
        return Loan.objects.filter(
            book=obj,
            status='borrowed'
        ).count()

    def get_available(self, obj):
        borrowed = Loan.objects.filter(
            book=obj,
            status='borrowed'
        ).count()

        return max(obj.quantity - borrowed, 0)